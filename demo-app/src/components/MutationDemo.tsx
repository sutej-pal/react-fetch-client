import React, { useState } from 'react';
import { usePlaceholderPost, usePlaceholderDelete } from '../api';

const MutationDemo: React.FC = () => {
  const [title, setTitle] = useState('');
  
  // 1. POST Mutation
  const { 
    mutate: createPost, 
    loading: creating, 
    data: newPost,
    error: createError,
    reset: resetCreate
  } = usePlaceholderPost('/posts');

  // 2. DELETE Mutation
  const { 
    mutate: deletePost, 
    loading: deleting,
    data: deleteRes,
    error: deleteError,
    reset: resetDelete
  } = usePlaceholderDelete('/posts/1');

  const handleCreate = async () => {
    if (!title) return;
    await createPost({ title, body: 'Sample body', userId: 1 });
    setTitle('');
  };

  const handleDelete = async () => {
    await deletePost({});
  };

  return (
    <div className="demo-grid">
      <div className="card">
        <h2>Create Post (POST)</h2>
        <div style={{ marginBottom: '1rem' }}>
          <input 
            value={title} 
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Post title..."
            style={{ padding: '0.4rem', width: '200px', marginRight: '0.5rem' }}
          />
          <button onClick={handleCreate} disabled={creating}>
            {creating ? 'Creating...' : 'Create Post'}
          </button>
        </div>

        {createError && <div className="status-badge status-error">Error: {createError.message}</div>}
        
        {(newPost as any) && (
          <div>
            <h3>Response:</h3>
            <pre>{JSON.stringify(newPost, null, 2)}</pre>
            <button onClick={resetCreate} style={{ marginTop: '0.5rem' }}>Reset</button>
          </div>
        )}
      </div>

      <div className="card">
        <h2>Delete Post (DELETE)</h2>
        <p>Attempt to delete post with ID: 1</p>
        <button onClick={handleDelete} disabled={deleting} style={{ background: '#f44336', color: 'white' }}>
          {deleting ? 'Deleting...' : 'Delete Post #1'}
        </button>

        {deleteError && <div className="status-badge status-error">Error: {deleteError.message}</div>}

        {(deleteRes as any) && (
          <div style={{ marginTop: '1rem' }}>
            <span className="status-badge status-cache">Post deleted successfully!</span>
            <pre style={{ marginTop: '1rem' }}>{JSON.stringify(deleteRes, null, 2)}</pre>
            <button onClick={resetDelete} style={{ marginTop: '0.5rem' }}>Reset</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MutationDemo;
