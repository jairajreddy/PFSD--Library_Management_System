from io import BytesIO
from tempfile import TemporaryDirectory

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient


class CatalogueCoverTests(TestCase):
    def test_cover_upload_and_replacement_in_public_catalogue(self):
        admin = APIClient()
        admin.force_login(get_user_model().objects.create_superuser('desk'))
        public = APIClient()
        photo = BytesIO()
        Image.new('RGB', (8, 8), 'green').save(photo, 'PNG')
        details = {'title': 'Test Book', 'author': 'Test Author', 'category': 'Fiction', 'isbn': '123', 'total_copies': 1}

        with TemporaryDirectory() as media_root, override_settings(MEDIA_ROOT=media_root):
            response = admin.post('/api/books/', {
                **details, 'cover_image': SimpleUploadedFile('cover.png', photo.getvalue(), content_type='image/png'),
            }, format='multipart')
            self.assertEqual(response.status_code, 201)
            self.assertTrue(response.json()['is_active'])
            cover = public.get('/api/catalog/').json()[0]['cover']
            self.assertRegex(cover, r'^/media/covers/[a-f0-9]+\.png$')

            url = 'https://example.com/book.jpg'
            book_path = f"/api/books/{response.json()['id']}/"
            replaced = admin.put(book_path, {**details, 'cover_url': url}, format='multipart')
            self.assertEqual(replaced.status_code, 200)
            self.assertEqual(public.get('/api/catalog/').json()[0]['cover'], url)
            self.assertEqual(admin.patch(book_path, {'clear_cover': True}, format='json').status_code, 200)
            self.assertEqual(public.get('/api/catalog/').json()[0]['cover'], '')
            self.assertEqual(admin.patch(book_path, {'is_active': False}, format='json').status_code, 200)
            self.assertEqual(public.get('/api/catalog/').json(), [])
