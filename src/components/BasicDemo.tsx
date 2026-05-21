import React, { useState } from 'react';
import { usePokeGet } from '../api';
import { RANDOM_POKEMON_NAMES } from '../constants/randomPokemonNames';
import { Button } from './Button';
import { InputField } from './InputField';
import { FeatureCard, DataItem, RawResponse } from './Common';
import { FetchMetrics } from './FetchMetrics';
import type { FetchSource } from '../utils/formatFetchTime';
import { CircleDashed } from 'lucide-react';

function normalizePokemonInput(raw: string): string {
  return raw.toLowerCase().replace(/\s/g, '');
}

function pickRandomPokemonName(): string {
  const index = Math.floor(Math.random() * RANDOM_POKEMON_NAMES.length);
  const name = RANDOM_POKEMON_NAMES[index];
  if (name) {
    return name;
  }
  return 'pikachu';
}

function getPokemonDisplaySpriteUrl(pokemon: Pokemon): string {
  const official = pokemon.sprites.other?.['official-artwork']?.front_default;
  if (official) {
    return official;
  }
  return pokemon.sprites.front_default;
}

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

const POKEMON_API_SOURCE = `// \`deps\` must include \`queryName\` so a URL change re-runs the request 
// (useGet’s effect does not depend on the url string by default).

const {
  data: pokemon,
  loading: pokeLoading,
  error: pokeError,
  responseTimeInMillis: pokeTime,
  refetch: refetchPoke,
} = usePokeGet<Pokemon>(\`/pokemon/\${queryName}\`, {
  cache: true,
  cacheTTL: 60_000,
  deps: [queryName],
});`;

const BasicDemo: React.FC = () => {
  const [inputValue, setInputValue] = useState('pikachu');
  const [queryName, setQueryName] = useState('pikachu');
  const [spriteDecodedForId, setSpriteDecodedForId] = useState<number | null>(null);

  const {
    data: pokemon,
    loading: pokeLoading,
    error: pokeError,
    responseTimeInMillis: pokeTime,
    refetch: refetchPoke,
  } = usePokeGet<Pokemon>(`/pokemon/${queryName}`, {
    cache: true,
    cacheTTL: 60_000,
    deps: [queryName],
  });

  const normalizedInput = normalizePokemonInput(inputValue);

  const runSearch = () => {
    const next = normalizePokemonInput(inputValue);
    if (next.length === 0) {
      return;
    }
    if (next === queryName) {
      refetchPoke();
      return;
    }
    setQueryName(next);
  };

  const fillRandomPokemonName = () => {
    setInputValue(pickRandomPokemonName());
  };

  const showResultBlock = !!pokemon;
  const showErrorBlock = !!pokeError;
  const showFetchMeta = pokeLoading || pokeTime != null;

  let fetchSource: FetchSource = 'network';
  if (!pokeLoading && pokeTime === 0) {
    fetchSource = 'cached';
  }

  const spriteDecodedForCurrentPokemon = spriteDecodedForId === pokemon?.id;

  let pokemonSpriteImageClassName =
    'pointer-events-none max-h-full max-w-full object-contain object-center transition-opacity duration-200 ease-out [image-rendering:auto]';
  if (pokemon) {
    if (spriteDecodedForCurrentPokemon) {
      pokemonSpriteImageClassName = `${pokemonSpriteImageClassName} opacity-100`;
    } else {
      pokemonSpriteImageClassName = `${pokemonSpriteImageClassName} opacity-0`;
    }
  }

  return (
    <FeatureCard
      title="useGet & caching"
      description="PokeAPI client: useGet runs on mount and supports cache and refetch."
      docs={POKEMON_API_SOURCE}
    >
      <div className="rounded-xl bg-card border border-edge p-6 flex flex-col">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
          <h4 className="text-secondary font-bold m-0">PokeAPI</h4>
          <div className="flex flex-wrap items-center gap-2 justify-end">
            {showFetchMeta && (
              <FetchMetrics
                loading={pokeLoading}
                source={fetchSource}
                responseTimeInMillis={pokeTime}
              />
            )}
          </div>
        </div>
        <p className="text-xs text-muted mb-4 m-0">
          The first request runs for the initial name on load. Surprise me only fills the field; press Search (or Enter)
          to fetch. Press Search again with the same name to see a cache hit (0ms response time).
        </p>
        <div className="flex flex-wrap gap-2 mb-4 items-stretch">
          <div className="relative min-w-[10rem] flex-1">
            <InputField
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Pokémon name"
              className="w-full pr-[9.5rem] sm:pr-40"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  runSearch();
                }
              }}
            />
            <button
              type="button"
              onClick={fillRandomPokemonName}
              className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full border border-secondary/40 bg-secondary/15 px-3 py-1 text-xs font-semibold text-secondary shadow-sm hover:bg-secondary/25 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 focus:ring-offset-bg transition-colors"
              aria-label="Fill search with a random Pokémon name"
            >
              Surprise me
            </button>
          </div>
          <Button
            variant="primary"
            size="sm"
            type="button"
            onClick={runSearch}
            disabled={pokeLoading || normalizedInput.length === 0}
            className="min-w-32  shrink-0"
          >
            {pokeLoading && <span className="flex items-center">
              <CircleDashed className="h-4 w-4 animate-spin" />
              <span className="ml-2">Searching</span>
            </span>}
            {!pokeLoading && 'Search'}
          </Button>
        </div>

        {showErrorBlock && (
          <div className="mb-4 py-2 px-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
            {pokeError.message}
          </div>
        )}

        {showResultBlock && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 rounded-xl bg-panel border border-edge">
              <div
                className="relative flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-bg ring-1 ring-edge"
                aria-busy={!spriteDecodedForCurrentPokemon}
              >
                {!spriteDecodedForCurrentPokemon && (
                  <div
                    className="absolute inset-0 z-10 flex items-center justify-center bg-panel/95 backdrop-blur-[1px]"
                    aria-hidden
                  >
                    <span className="sr-only">Loading Pokémon artwork</span>
                    <span className="h-9 w-9 animate-spin rounded-full border-2 border-secondary/25 border-t-secondary" />
                  </div>
                )}
                <img
                  key={pokemon.id}
                  src={getPokemonDisplaySpriteUrl(pokemon)}
                  alt={pokemon.name}
                  width={256}
                  height={256}
                  decoding="async"
                  {...({ fetchpriority: 'high' } as React.ImgHTMLAttributes<HTMLImageElement>)}
                  onLoad={() => setSpriteDecodedForId(pokemon.id)}
                  onError={() => setSpriteDecodedForId(pokemon.id)}
                  className={pokemonSpriteImageClassName}
                />
              </div>
              <div>
                <div className="text-xl font-bold capitalize text-fg">{pokemon.name}</div>
                <div className="text-xs text-muted font-mono">
                  #{pokemon.id.toString().padStart(3, '0')}
                </div>
                <div className="flex gap-1 mt-2 flex-wrap">
                  {pokemon.abilities.slice(0, 3).map((a: (typeof pokemon.abilities)[number]) => (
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
        )}
        {!showResultBlock && !showErrorBlock && (
          <div className="flex flex-col items-center justify-center py-10 text-muted/60">
            <span className="text-4xl mb-2">🔍</span>
            <p className="text-sm text-center px-2">
              {!pokemon && !pokeLoading && !pokeError && <>Search for a Pokémon by name.</>}
              {pokeLoading && <>Loading…</>}
            </p>
          </div>
        )}
      </div>
    </FeatureCard>
  );
};

export default BasicDemo;
