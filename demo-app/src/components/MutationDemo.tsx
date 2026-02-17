import React, { useState } from 'react';
import { usePlaceholderPost, usePlaceholderDelete } from '../api';
import { FeatureCard, DataItem, RawResponse } from './Common';

interface Post {
  id: number;
  title: string;
  body: string;
  userId: number;
}

interface DeletePayload {
  deleted?: boolean;
  id?: number;
}

const MutationDemo: React.FC = () => {
  const [title, setTitle] = useState('');

  const {
    mutate: createPost,
    loading: creating,
    data: newPost,
    error: createError,
    reset: resetCreate,
    responseTimeInMillis: createTime,
  } = usePlaceholderPost<Post>('/posts');

  const {
    mutate: deletePost,
    loading: deleting,
    data: deleteRes,
    reset: resetDelete,
    responseTimeInMillis: deleteTime,
  } = usePlaceholderDelete<DeletePayload>('/posts/1');

  const handleCreate = () => {
    if (!title.trim()) return;
    createPost({
      title: title.trim(),
      body: 'Sample body for the new post.',
      userId: 1,
    });
    setTitle('');
  };

  const handleDelete = () => {
    deletePost({});
  };

  const loading = creating || deleting;
  const status: 'loading' | 'success' | null = loading ? 'loading' : newPost || deleteRes ? 'success' : null;
  const responseTime = createTime ?? deleteTime ?? undefined;

  return (
    <FeatureCard
      title="Mutations (usePost, useDelete)"
      description="Declarative mutation hooks: usePost and useDelete with loading state, error handling, and response time."
      docs="createFetchHooks(client) → usePost(url), useDelete(url). Call mutate(payload) to run; data/error/responseTimeInMillis are typed."
      status={status}
      responseTime={responseTime}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="rounded-xl bg-card border border-edge p-6 flex flex-col">
          <h4 className="text-primary font-bold mt-0 mb-2">Create post</h4>
          <p className="text-muted text-sm mb-4">
            <code className="text-primary/80">usePost</code> sends a POST; the UI shows the created
            resource.
          </p>
          <div className="flex gap-2 mb-6">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Post title"
              className="flex-1 px-3 py-2 rounded-lg border border-edge bg-bg text-fg placeholder-muted focus:outline-none focus:ring-2 focus:ring-primary text-sm"
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            />
            <button
              type="button"
              className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold disabled:opacity-50 transition-all"
              onClick={handleCreate}
              disabled={creating}
            >
              Publish
            </button>
          </div>

          {createError && (
            <div className="mb-4 py-2 px-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {createError.message}
            </div>
          )}

          {newPost ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[0.65rem] font-bold uppercase text-primary tracking-wide">
                    New post
                  </span>
                  <span className="text-[0.65rem] text-muted">ID: {newPost.id}</span>
                </div>
                <h5 className="m-0 text-base font-bold text-fg">{newPost.title}</h5>
                <p className="text-sm text-muted mt-2 mb-4">{newPost.body}</p>
                <div className="pt-3 border-t border-edge space-y-0">
                  <DataItem label="User ID" value={newPost.userId} icon="👤" />
                </div>
              </div>
              <button
                type="button"
                className="w-full py-2 rounded-lg border border-edge text-muted hover:bg-panel text-xs font-semibold uppercase transition-colors"
                onClick={resetCreate}
              >
                Create another
              </button>
              <RawResponse data={newPost} title="raw response" />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 border-2 border-dashed border-edge rounded-xl text-muted/50">
              <span className="text-3xl mb-2">📝</span>
              <p className="text-xs font-semibold uppercase">Draft</p>
            </div>
          )}
        </div>

        <div className="rounded-xl bg-card border border-edge p-6 flex flex-col">
          <h4 className="text-accent font-bold mt-0 mb-2">Delete post</h4>
          <p className="text-muted text-sm mb-6">
            <code className="text-accent/80">useDelete</code> runs DELETE; the UI reflects the result.
          </p>

          <div className="p-6 rounded-xl bg-panel border border-edge flex flex-col items-center text-center">
            <div
              className={`p-4 rounded-full mb-4 transition-all duration-300 ${
                deleteRes ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/10 text-red-400'
              }`}
            >
              {deleteRes ? (
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </div>
            <h5 className="m-0 text-fg font-bold">
              {deleteRes ? 'Item removed' : 'Target post #1'}
            </h5>
            <p className="text-xs text-muted mt-2 max-w-[200px]">
              {deleteRes
                ? 'DELETE completed successfully.'
                : 'Click below to run DELETE for post 1.'}
            </p>
            <button
              type="button"
              className={`mt-6 w-full py-2 rounded-xl font-semibold text-sm transition-all disabled:opacity-50 ${
                deleteRes
                  ? 'border border-edge text-muted hover:bg-panel'
                  : 'bg-gradient-to-br from-red-500 to-red-700 text-white hover:brightness-110'
              }`}
              onClick={deleteRes ? resetDelete : handleDelete}
              disabled={deleting}
            >
              {deleting ? 'Deleting…' : deleteRes ? 'Reset demo' : 'Confirm delete'}
            </button>
          </div>
          {deleteRes != null && (
            <RawResponse data={deleteRes} title="raw response" />
          )}
        </div>
      </div>
    </FeatureCard>
  );
};

export default MutationDemo;
