import React, { useState } from 'react';
import { usePokeGet, usePlaceholderGet } from '../api';
import { FeatureCard, DataItem, RawResponse } from './Common';

interface Pokemon {
  name: string;
  weight: number;
  height: number;
  id: number;
  base_experience: number;
  abilities: { ability: { name: string } }[];
  sprites: {
    front_default: string;
    other?: { 'official-artwork'?: { front_default: string } };
  };
}

interface Post {
  id: number;
  title: string;
  body: string;
}

function status(
  loading: boolean,
  data: Pokemon | Post[] | null,
  time: number | null
): 'loading' | 'success' | 'cache' | null {
  if (loading) return 'loading';
  if (time === 0) return 'cache';
  if (data) return 'success';
  return null;
}

const LoadingDemo: React.FC = () => {
  const [pokemonName, setPokemonName] = useState('pikachu');

  const {
    data: pokemon,
    loading: pokeLoading,
    error: pokeError,
    responseTimeInMillis: pokeTime,
    refetch: refetchPoke,
  } = usePokeGet<Pokemon>(`/pokemon/${pokemonName}`, {
    cache: true,
    cacheTTL: 60_000,
  });

  const {
    data: posts,
    loading: postsLoading,
    responseTimeInMillis: postsTime,
    refetch: refetchPosts,
  } = usePlaceholderGet<Post[]>('/posts?_limit=3');

  const st = status(
    pokeLoading || postsLoading,
    pokemon ?? posts ?? null,
    pokeTime ?? postsTime ?? null
  );

  return (
    <FeatureCard
      title="Loading Demo"
      description="Sample Loading Demo"
      status={st}
    >
      <div>Description</div>
      </FeatureCard>
  );
};

export default LoadingDemo;
