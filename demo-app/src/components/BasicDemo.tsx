import React, { useState } from 'react';
import { usePokeGet, usePlaceholderGet } from '../api';

const BasicDemo: React.FC = () => {
  const [pokemonName, setPokemonName] = useState('pikachu');
  
  // 1. Fetching from PokeAPI with caching
  const { 
    data: pokemon, 
    loading: pokeLoading, 
    error: pokeError, 
    responseTimeInMillis: pokeTime,
    refetch: refetchPoke 
  } = usePokeGet(`/pokemon/${pokemonName}`, {
    cache: true,
    cacheTTL: 60000, // 1 minute
  });

  // 2. Fetching from JSONPlaceholder
  const { 
    data: posts, 
    loading: postsLoading, 
    responseTimeInMillis: postsTime,
    refetch: refetchPosts 
  } = usePlaceholderGet('/posts?_limit=3');

  return (
    <div className="demo-grid">
      <div className="card">
        <h2>PokeAPI (Cached)</h2>
        <div style={{ marginBottom: '1rem' }}>
          <input 
            value={pokemonName} 
            onChange={(e) => setPokemonName(e.target.value.toLowerCase())}
            placeholder="Pokemon name..."
            style={{ marginRight: '0.5rem', padding: '0.4rem' }}
          />
          <button onClick={() => refetchPoke()}>Refetch</button>
        </div>

        {pokeLoading && <span className="status-badge status-loading">Loading...</span>}
        {pokeTime === 0 && <span className="status-badge status-cache">From Cache</span>}
        {pokeTime !== null && pokeTime > 0 && (
          <span className="status-badge">Network: {pokeTime}ms</span>
        )}

        {pokeError && <div className="status-badge status-error">Error: {pokeError.message}</div>}
        
        {(pokemon as any) && (
          <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <img src={(pokemon as any).sprites?.front_default} alt={pokemonName} style={{ width: 80 }} />
            <div>
              <div style={{ fontWeight: 'bold', textTransform: 'capitalize' }}>{(pokemon as any).name}</div>
              <div style={{ fontSize: '0.8rem' }}>Weight: {(pokemon as any).weight}</div>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <h2>JSONPlaceholder</h2>
        {postsLoading && <span className="status-badge status-loading">Loading...</span>}
        {postsTime !== null && <span className="status-badge">Time: {postsTime}ms</span>}
        <button onClick={() => refetchPosts()} style={{ marginLeft: '0.5rem' }}>Refresh Posts</button>

        <ul className="item-list">
          {(posts as any[])?.map(post => (
            <li key={post.id}>
              <strong>{post.title}</strong>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default BasicDemo;
