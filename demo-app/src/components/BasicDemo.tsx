import React, { useState } from 'react';
import { usePokeGet } from '../api';
import { Button } from './Button';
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

const BasicDemo: React.FC = () => {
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

  const st = status(pokeLoading, pokemon, pokeTime);

  return (
    <FeatureCard
      title="useGet & caching"
      description="PokeAPI client: useGet runs on mount and supports cache and refetch."
      docs="createFetchClient(baseURL) + createFetchHooks(client) → useGet(url, { cache, cacheTTL, params }). Data is typed; response is rendered in UI."
      status={st}
      responseTime={pokeTime ?? undefined}
    >
      <div className="rounded-xl bg-card border border-edge p-6 flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h4 className="text-secondary font-bold m-0">PokeAPI</h4>
          <span className="text-[0.65rem] bg-secondary/20 text-secondary px-2 py-0.5 rounded font-semibold uppercase">
            useGet
          </span>
        </div>
          <div className="flex gap-2 mb-6">
            <input
              type="text"
              value={pokemonName}
              onChange={(e) => setPokemonName(e.target.value.toLowerCase().replace(/\s/g, ''))}
              placeholder="Pokémon name"
              className="flex-1 px-3 py-2 rounded-lg border border-edge bg-bg text-fg placeholder-muted focus:outline-none focus:ring-2 focus:ring-primary text-sm"
              onKeyDown={(e) => e.key === 'Enter' && refetchPoke()}
            />
            <Button
              variant="primary"
              size="sm"
              onClick={() => refetchPoke()}
              disabled={pokeLoading}
            >
              Search
            </Button>
          </div>

          {pokeError && (
            <div className="mb-4 py-2 px-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {pokeError.message}
            </div>
          )}

          {pokemon ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-panel border border-edge">
                <img
                  src={
                    pokemon.sprites.other?.['official-artwork']?.front_default ??
                    pokemon.sprites.front_default
                  }
                  alt={pokemon.name}
                  className="w-24 h-24 object-contain"
                />
                <div>
                  <div className="text-xl font-bold capitalize">{pokemon.name}</div>
                  <div className="text-xs text-muted font-mono">
                    #{pokemon.id.toString().padStart(3, '0')}
                  </div>
                  <div className="flex gap-1 mt-2 flex-wrap">
                    {pokemon.abilities.slice(0, 3).map((a) => (
                      <span
                        key={a.ability.name}
                        className="px-1.5 py-0.5 rounded bg-primary/20 text-primary text-[0.65rem] font-semibold uppercase"
                      >
                        {a.ability.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="space-y-0">
                <DataItem label="Base experience" value={`${pokemon.base_experience} XP`} icon="✨" />
                <DataItem label="Height" value={`${pokemon.height / 10} m`} icon="📏" />
                <DataItem label="Weight" value={`${pokemon.weight / 10} kg`} icon="⚖️" />
              </div>
              <RawResponse data={pokemon} title="raw response" />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-muted/60">
              <span className="text-4xl mb-2">🔍</span>
              <p className="text-sm">Search for a Pokémon</p>
            </div>
          )}
      </div>
    </FeatureCard>
  );
};

export default BasicDemo;
