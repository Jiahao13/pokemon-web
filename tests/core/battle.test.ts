import { describe, expect, test } from 'vitest';
import { Battle } from '../../src/core/battle';
import { makeMon, move } from '../helpers';

const one = () => 1;

describe('Battle', () => {
  test('faster_mon_moves_first', () => {
    const player = makeMon({ stats: { spe: 50 } });
    const foe = makeMon({ stats: { spe: 100 } });
    const events = new Battle(player, foe, one).resolveTurn({ kind: 'move', index: 0 });
    const used = events.filter((e) => e.kind === 'used');
    expect(used[0]).toMatchObject({ side: 'foe' });
    expect(used[1]).toMatchObject({ side: 'player' });
  });

  test('foe_faints_ends_battle_with_player_winner', () => {
    const player = makeMon({ stats: { spe: 100 } });
    const foe = makeMon({ hp: 1, stats: { spe: 10 } });
    const b = new Battle(player, foe, one);
    const events = b.resolveTurn({ kind: 'move', index: 0 });
    expect(events).toContainEqual({ kind: 'faint', side: 'foe' });
    expect(events.at(-1)).toEqual({ kind: 'end', winner: 'player' });
    expect(events.filter((e) => e.kind === 'used')).toHaveLength(1);
    expect(b.isOver()).toBe(true);
  });

  test('move_with_accuracy_miss_when_rng_high', () => {
    const player = makeMon({ moves: [move({ accuracy: 50 })] });
    const foe = makeMon({ stats: { spe: 1 } });
    const events = new Battle(player, foe, () => 0.9).resolveTurn({ kind: 'move', index: 0 });
    expect(events).toContainEqual({ kind: 'miss', side: 'player' });
  });

  test('pp_decrement_on_use', () => {
    const player = makeMon({ moves: [move({ pp: 10 })] });
    new Battle(player, makeMon(), one).resolveTurn({ kind: 'move', index: 0 });
    expect(player.moves[0].pp).toBe(9);
  });

  test('no_pp_left_uses_struggle', () => {
    const player = makeMon({ maxHp: 200, stats: { spe: 100 } });
    player.moves[0].pp = 0;
    const foe = makeMon({ stats: { spe: 1 } });
    const events = new Battle(player, foe, one).resolveTurn({ kind: 'move', index: 0 });
    expect(events).toContainEqual({ kind: 'used', side: 'player', move: 'struggle' });
    expect(events).toContainEqual({ kind: 'damage', side: 'player', amount: 50 }); // recul = 1/4 de 200
  });

  test('run_ends_battle_with_ran_event', () => {
    const b = new Battle(makeMon(), makeMon(), one);
    const events = b.resolveTurn({ kind: 'run' });
    expect(events).toEqual([{ kind: 'ran' }, { kind: 'end', winner: null }]);
    expect(b.isOver()).toBe(true);
  });
});

describe('Battle item turn', () => {
  test('item_turn_only_foe_acts', () => {
    const b = new Battle(makeMon(), makeMon(), one);
    const events = b.resolveTurn({ kind: 'item' });
    expect(events.filter((e) => e.kind === 'used')).toEqual([{ kind: 'used', side: 'foe', move: 'test-move' }]);
  });
});
