import { useEffect, useState } from 'react';
import { ImagePlus, Save } from 'lucide-react';
import Dialog from './Dialog.jsx';

const fields = [
  ['title', 'Title', 255],
  ['author', 'Author', 255],
  ['category', 'Category', 100],
  ['isbn', 'ISBN', 17],
];

function CoverPicker({ book }) {
  const [source, setSource] = useState('keep');
  const [url, setUrl] = useState(book.cover_url ?? '');
  const [photo, setPhoto] = useState(null);
  const [failed, setFailed] = useState('');

  useEffect(() => {
    if (photo) return () => URL.revokeObjectURL(photo);
  }, [photo]);

  const preview = { keep: book.cover, url: url.trim(), upload: photo }[source];
  const canPreview = preview && failed !== preview && (source !== 'url' || /^https?:\/\//i.test(preview));

  return <fieldset className="cover-picker">
    <div className="preview">
      {canPreview ? <img alt="Book cover preview" src={preview} referrerPolicy="no-referrer" onError={() => setFailed(preview)} /> : <ImagePlus />}
    </div>
    <div className="grid min-w-0 gap-3">
      <label className="field">Cover source
        <select value={source} onChange={event => {
          setSource(event.target.value);
          setPhoto(null);
          setFailed('');
        }}>
          <option value="keep">{book.cover ? 'Keep current cover' : 'No cover'}</option>
          <option value="url">Image URL</option>
          <option value="upload">Upload a photo</option>
          {book.cover && <option value="remove">Remove current cover</option>}
        </select>
      </label>
      {source === 'url' && <label className="field">Image URL
        <input type="url" name="cover_url" required maxLength={2048} placeholder="https://example.com/cover.jpg"
          value={url} onChange={event => { setUrl(event.target.value); setFailed(''); }} />
      </label>}
      {source === 'upload' && <div className="field">
        <label htmlFor="cover-photo">Cover photo</label>
        <input id="cover-photo" name="cover_image" type="file" required accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={event => {
            const file = event.target.files[0];
            event.target.setCustomValidity(file?.size > 5 * 1024 * 1024 ? 'Choose a photo up to 5 MB.' : '');
            setPhoto(file && event.target.validity.valid ? URL.createObjectURL(file) : null);
          }} />
        <small>JPEG, PNG, WebP or GIF up to 5 MB</small>
      </div>}
      {source === 'remove' && <input type="hidden" name="clear_cover" value="true" />}
      {failed && failed === preview && <small role="status">This image couldn’t be previewed. Check the source.</small>}
    </div>
  </fieldset>;
}

export default function BookEditor({ book, onClose, onSave, pending, error }) {
  function submit(event) {
    event.preventDefault();
    onSave(new FormData(event.currentTarget));
  }

  return <Dialog className="editor" title={book.id ? 'Edit book' : 'Add a book'} onClose={onClose} pending={pending}>
    <form onSubmit={submit}>
      <fieldset className="editor-fields" disabled={pending}>
        {fields.map(([name, label, maxLength]) => <label key={name} className="field">{label}
          <input name={name} required maxLength={maxLength} defaultValue={book[name]} />
        </label>)}
        <label className="field">Total copies
          <input name="total_copies" type="number" required min={0} defaultValue={book.total_copies ?? 1} />
        </label>
        <label className="field">Description
          <textarea name="description" defaultValue={book.description} rows="2" />
        </label>
        <CoverPicker book={book} />
      </fieldset>
      {error && <p role="alert" className="feedback error">{error}</p>}
      <div className="dialog-actions">
        <button className="button outline" disabled={pending} type="button" onClick={onClose}>Cancel</button>
        <button className="button" disabled={pending}><Save />{pending ? 'Saving…' : book.id ? 'Save changes' : 'Add book'}</button>
      </div>
    </form>
  </Dialog>;
}
