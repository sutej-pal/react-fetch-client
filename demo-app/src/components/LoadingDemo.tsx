import React, { useState } from 'react';
import { usePokeGet } from '../api';
import { FeatureCard } from './Common';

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

function status(
  loading: boolean,
  data: Pokemon | null,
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
    responseTimeInMillis: pokeTime,
  } = usePokeGet<Pokemon>(`/pokemon/${pokemonName}`, {
    cache: true,
    cacheTTL: 60_000,
  });

  const st = status(pokeLoading, pokemon, pokeTime);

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
