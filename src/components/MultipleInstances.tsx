import React, { useState } from 'react';
import { CircleDashed } from 'lucide-react';
import { usePlaceholderGet } from '../api';
import { Button } from './Button';
import { FeatureCard, DataItem, RawResponse } from './Common';
import { FetchMetrics } from './FetchMetrics';
import { formatFetchTime } from '../utils/formatFetchTime';
import { InputField } from './InputField';

interface Post {
  id: number;
  userId: number;
  title: string;
  body: string;
}

interface User {
  id: number;
  name: string;
  username: string;
  email: string;
}

function normalizeNumericIdInput(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return '1';
  }
  const digitsOnly = trimmed.replace(/\D/g, '');
  if (digitsOnly.length === 0) {
    return '1';
  }
  return digitsOnly;
}

const MULTIPLE_USE_GET_SOURCE = `const postId = '1';
const userId = '1';

const {
  data: post,
  loading: postLoading,
  error: postError,
  responseTimeInMillis: postTime,
  refetch: refetchPost,
} = useGet<Post>(\`posts/\${postId}\`, {
  cache: false,
  deps: [postId],
});

const {
  data: user,
  loading: userLoading,
  error: userError,
  responseTimeInMillis: userTime,
  refetch: refetchUser,
} = useGet<User>(\`users/\${userId}\`, {
  cache: false,
  deps: [userId],
});

// Same ID again? deps unchanged — call refetch() to hit the network.`;

const DEFAULT_ID = '1';

const MultipleInstances: React.FC = () => {
  const [postIdInput, setPostIdInput] = useState(DEFAULT_ID);
  const [committedPostId, setCommittedPostId] = useState(DEFAULT_ID);
  const postEndpoint = `posts/${committedPostId}`;

  const [userIdInput, setUserIdInput] = useState(DEFAULT_ID);
  const [committedUserId, setCommittedUserId] = useState(DEFAULT_ID);
  const userEndpoint = `users/${committedUserId}`;

  const {
    data: post,
    loading: postLoading,
    error: postError,
    responseTimeInMillis: postTime,
    refetch: refetchPost,
  } = usePlaceholderGet<Post>(postEndpoint, {
    cache: false,
    deps: [postEndpoint],
  });

  const {
    data: user,
    loading: userLoading,
    error: userError,
    responseTimeInMillis: userTime,
    refetch: refetchUser,
  } = usePlaceholderGet<User>(userEndpoint, {
    cache: false,
    deps: [userEndpoint],
  });

  function commitPostId() {
    const next = normalizeNumericIdInput(postIdInput);
    setPostIdInput(next);
    if (next === committedPostId) {
      void refetchPost();
      return;
    }
    setCommittedPostId(next);
  }

  function commitUserId() {
    const next = normalizeNumericIdInput(userIdInput);
    setUserIdInput(next);
    if (next === committedUserId) {
      void refetchUser();
      return;
    }
    setCommittedUserId(next);
  }

  const showPostMeta = postLoading || postTime != null;
  const showUserMeta = userLoading || userTime != null;

  return (
    <FeatureCard
      title="Multiple Instances"
      description="Call the generated useGet hook as many times as needed. Each instance owns its own loading, error, data, and refetch state."
      docs={MULTIPLE_USE_GET_SOURCE}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl bg-panel border border-edge p-4">
          <div className="flex items-center justify-between mb-3 gap-2">
            <h4 className="m-0 font-bold text-primary">Post request</h4>
            {showPostMeta && (
              <FetchMetrics loading={postLoading} source="network" responseTimeInMillis={postTime} />
            )}
          </div>
          {postError && (
            <div className="mb-4 py-2 px-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {postError.message}
            </div>
          )}
          <div className="mb-4 flex gap-2 sm:flex-row sm:flex-wrap sm:items-end justify-between">
            <label
              htmlFor="getpost"
              className="flex items-center justify-between min-w-0 gap-2 text-xs font-semibold uppercase tracking-wide text-muted"
            >
              <div>Post&nbsp;&nbsp;ID:</div>
              <InputField
                type="text"
                id="getpost"
                inputMode="numeric"
                value={postIdInput}
                onChange={(event) => setPostIdInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    commitPostId();
                  }
                }}
                placeholder="e.g. 1"
                className="min-w-24 max-w-28"
                mono
                aria-label="JSONPlaceholder post id"
              />
            </label>
            <Button
              variant="primary"
              size="sm"
              type="button"
              onClick={() => commitPostId()}
              disabled={postLoading}
              className="inline-flex items-center justify-center gap-2 min-w-28"
              aria-busy={postLoading}
            >
              {postLoading && (
                <CircleDashed className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
              )}
              Get post
            </Button>
          </div>
          {post && (
            <>
              <DataItem label="ID" value={post.id} />
              <DataItem label="User ID" value={post.userId} />
              <DataItem label="Title" value={post.title} className="max-w-60 truncate text-right" />
              <DataItem label="Fetch time" value={formatFetchTime(postLoading, postTime)} />
              <RawResponse data={post} title="post response" />
            </>
          )}
        </div>

        <div className="rounded-xl bg-panel border border-edge p-4">
          <div className="flex items-center justify-between mb-3 gap-2">
            <h4 className="m-0 font-bold text-secondary">User request</h4>
            {showUserMeta && (
              <FetchMetrics loading={userLoading} source="network" responseTimeInMillis={userTime} />
            )}
          </div>
          {userError && (
            <div className="mb-4 py-2 px-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {userError.message}
            </div>
          )}
          <div className="mb-4 flex gap-2 sm:flex-row sm:flex-wrap sm:items-end justify-between">
            <label
              htmlFor="getuser"
              className="flex items-center justify-between min-w-0 gap-2 text-xs font-semibold uppercase tracking-wide text-muted"
            >
              <div>User&nbsp;ID:</div>
              <InputField
                type="text"
                id="getuser"
                inputMode="numeric"
                value={userIdInput}
                onChange={(event) => setUserIdInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    commitUserId();
                  }
                }}
                placeholder="e.g. 1"
                className="min-w-24 max-w-28"
                mono
                ringColorClass="focus:ring-secondary"
                aria-label="JSONPlaceholder user id"
              />
            </label>
            <Button
              variant="primary"
              size="sm"
              type="button"
              onClick={() => commitUserId()}
              disabled={userLoading}
              className="inline-flex items-center justify-center gap-2 min-w-28"
              aria-busy={userLoading}
            >
              {userLoading && <CircleDashed className="h-4 w-4 shrink-0 animate-spin" aria-hidden />}
              Get user
            </Button>
          </div>
          {user && (
            <>
              <DataItem label="Name" value={user.name} />
              <DataItem label="Username" value={`@${user.username}`} />
              <DataItem label="Email" value={user.email} />
              <DataItem label="Fetch time" value={formatFetchTime(userLoading, userTime)} />
              <RawResponse data={user} title="user response" />
            </>
          )}
        </div>
      </div>
    </FeatureCard>
  );
};

export default MultipleInstances;
