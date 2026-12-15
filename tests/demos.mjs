import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {search, dungeon, routes} from '../demos/paths.js'
import {indexCards, trace} from '../demos/data.js'
import {initial, move, moves, choose, winner} from '../demos/games.js'

function data(name) {
  return JSON.parse(readFileSync(new URL('../demos/' + name + '.json', import.meta.url)))
}

test('Hollowlight agrees with the Python game on all three maps', () => {
  // Cost, path length in cells and explored count, including both endpoints.
  const expected = [
    [[14,15,15], [14,15,55], [14,15,57], [14,15,15]],
    [[38,15,15], [38,15,55], [22,23,58], [22,23,36]],
    Array(4).fill([null,0,31])
  ]
  for (const [level, runs] of expected.entries()) {
    const grid = dungeon(level)
    const actual = ['DFS','BFS','UCS','A*'].map(method => {
      const {cost, path, explored} = search(grid, method)
      if (path.length) {
        assert.equal(path[0], 86)
        assert.equal(path.at(-1), 100)
        assert.equal(cost, path.slice(1).reduce((sum, id) => {
          assert.notEqual(grid[id], '#')
          return sum + (grid[id] === '~' ? 5 : 1)
        }, 0))
      }
      return [cost, path.length, explored.length]
    })
    assert.deepEqual(actual, runs)
  }
})

test('Dispatch Route finds the two legs and all seven stops are connected', () => {
  const {nodes, edges} = data('city')
  const {paths, distance} = routes(nodes, edges, 'C')
  assert.deepEqual(paths.A, ['C','B','A'])
  assert.equal(distance.A + distance.D, 12)
  for (const id of Object.keys(nodes)) {
    assert.ok(Number.isFinite(distance[id]))
    assert.equal(routes(nodes, edges, id).distance.C, distance[id])
  }
})

test('Grove corrects a typo, deduplicates terms and ranks by score then ID', () => {
  const cards = data('catalog')
  assert.equal(cards.length, 100)
  const query = indexCards(cards)
  assert.equal(query('binary serch').suggestion, 'binary search')
  const {results} = query('binary search')
  assert.equal(results[0].card.Title, 'Binary search')
  assert.equal(results[0].score, 20)
  assert.equal(query('binary binary').results[0].score, 5)
  for (const [i, match] of results.entries()) {
    if (!i) continue
    const prev = results[i-1]
    assert.ok(prev.score > match.score ||
      (prev.score === match.score && +prev.card.ID < +match.card.ID))
  }
})

test('Each lake observation contributes to exactly one score band', () => {
  const rows = data('lakes')
  const totals = [0,0,0]
  for (const {count, bands} of rows) {
    assert.equal(bands.reduce((s,n) => s+n, 0), count)
    bands.forEach((n,i) => { totals[i] += n })
  }
  assert.deepEqual(totals, [4128,4929,3183])
})

test('The activity replay visits every active day without skipping a cell', () => {
  const {active} = data('calendar')
  const path = trace(active)
  for (const [x,y] of active) assert.ok(path.some(([a,b]) => a===x && b===y))
  for (const [i, [x,y]] of path.entries()) {
    if (i) assert.equal(Math.abs(path[i-1][0]-x) + Math.abs(path[i-1][1]-y), 1)
  }
})

test('The nine-board opponent follows the forced board through a complete game', () => {
  assert.equal(winner(['=','=','=','X','','','O','','']), '')
  let state = initial()
  for (let turn=0; !state.end && turn<81; turn++) {
    const legal = moves(state)
    const index = state.turn === 'X' ? legal[0] : choose(state)
    assert.ok(legal.includes(index))
    if (state.target !== -1) assert.equal(Math.floor(index/9), state.target)
    state = move(state, index)
    assert.equal(state.target, state.owners[index%9] ? -1 : index%9)
  }
  assert.ok(state.end)
  assert.deepEqual(moves(state), [])
})
