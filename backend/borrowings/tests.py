from datetime import timedelta

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from books.models import Book
from .models import Borrowing


class LibraryWorkflowTests(TestCase):
    def setUp(self):
        self.admin = get_user_model().objects.create_superuser('librarian', password='Admin-test-pass-42!')
        self.member = APIClient(enforce_csrf_checks=True)
        self.staff = APIClient(enforce_csrf_checks=True)

    def post(self, client, path, data=None):
        return client.post(path, data or {}, format='json', HTTP_X_CSRFTOKEN=client.cookies['csrftoken'].value)

    def test_registration_role_and_session_permissions(self):
        details = {'username': 'reader', 'email': 'reader@example.com', 'password': 'Reader-test-pass-42!', 'is_staff': True}
        self.assertEqual(self.member.post('/api/auth/register/', details).status_code, 403)
        self.member.get('/api/auth/csrf/')
        first_token = self.member.cookies['csrftoken'].value
        created = self.post(self.member, '/api/auth/register/', details)
        self.assertEqual(created.status_code, 201)
        self.assertNotEqual(first_token, self.member.cookies['csrftoken'].value)
        self.assertEqual(self.member.get('/api/auth/me/').json()['role'], 'member')
        self.assertEqual(self.member.get('/api/users/').status_code, 403)
        self.assertEqual(self.post(self.member, '/api/books/').status_code, 403)
        self.assertEqual(self.post(self.member, '/api/borrowings/1/return/').status_code, 403)
        self.assertEqual(self.post(self.member, '/api/auth/logout/').status_code, 204)
        self.assertEqual(self.member.get('/api/auth/me/').status_code, 403)
        self.assertEqual(self.post(self.member, '/api/auth/admin-login/', details).status_code, 401)
        self.assertEqual(self.post(self.member, '/api/auth/login/', details).status_code, 200)

    def test_book_lifecycle_and_fines(self):
        self.staff.get('/api/auth/csrf/')
        credentials = {'username': self.admin.username, 'password': 'Admin-test-pass-42!'}
        self.assertEqual(self.post(self.staff, '/api/auth/login/', credentials).status_code, 401)
        self.assertEqual(self.post(self.staff, '/api/auth/admin-login/', credentials).status_code, 200)
        details = {'title': 'The Time Machine', 'author': 'H. G. Wells', 'category': 'Fiction', 'isbn': '9780141439976', 'total_copies': 1}
        created = self.post(self.staff, '/api/books/', details)
        self.assertEqual(created.status_code, 201)
        book_id = created.json()['id']
        self.assertEqual(created.json()['available_copies'], 1)

        self.member.get('/api/auth/csrf/')
        self.assertEqual(self.post(self.member, '/api/auth/register/', {'username': 'member', 'email': 'member@example.com', 'password': 'Long test phrase 42!'}).status_code, 201)
        self.assertEqual(len(self.member.get('/api/books/?search=Wells').json()), 1)
        loan = self.post(self.member, '/api/borrowings/borrow/', {'book': book_id})
        self.assertEqual(loan.status_code, 201)
        self.assertEqual(loan.json()['due_on'], str(timezone.localdate() + timedelta(days=14)))
        self.assertEqual(self.post(self.member, '/api/borrowings/borrow/', {'book': book_id}).status_code, 409)
        self.assertEqual(self.member.get('/api/books/').json(), [])

        other = APIClient()
        other.force_login(get_user_model().objects.create_user('another-reader'))
        self.assertEqual(other.post('/api/borrowings/borrow/', {'book': book_id}).status_code, 409)
        self.assertEqual(other.get('/api/borrowings/my/').json(), [])
        book_path = f'/api/books/{book_id}/'
        headers = {'HTTP_X_CSRFTOKEN': self.staff.cookies['csrftoken'].value}
        self.assertEqual(self.staff.patch(book_path, {'total_copies': 0}, format='json', **headers).status_code, 400)
        self.assertEqual(self.staff.delete(book_path, **headers).status_code, 409)
        self.assertEqual(self.staff.patch(book_path, {'total_copies': 2}, format='json', **headers).json()['available_copies'], 1)

        loan_id = loan.json()['id']
        today = timezone.localdate()
        Borrowing.objects.filter(pk=loan_id).update(borrowed_on=today - timedelta(days=17), due_on=today - timedelta(days=3))
        self.assertEqual(self.member.get('/api/borrowings/my/').json()[0]['fine'], 15)
        self.assertEqual(self.staff.get('/api/borrowings/').json()[0]['status'], 'overdue')
        returned = self.post(self.staff, f'/api/borrowings/{loan_id}/return/')
        self.assertEqual(returned.status_code, 200)
        self.assertEqual(returned.json()['fine'], 15)
        self.assertEqual(returned.json()['returned_on'], str(today))
        self.assertEqual(self.post(self.staff, f'/api/borrowings/{loan_id}/return/').status_code, 409)
        self.assertEqual(Book.objects.get(pk=book_id).available_copies, 2)
        self.assertFalse(self.staff.delete(book_path, **headers).json()['is_active'])
        self.assertEqual(self.member.get('/api/borrowings/my/').json()[0]['status'], 'returned')
        self.assertEqual(self.member.get('/api/books/').json(), [])
