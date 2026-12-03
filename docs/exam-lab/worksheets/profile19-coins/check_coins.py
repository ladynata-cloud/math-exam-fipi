"""Check the invariant and the constructive proof against the complete move graph."""
from collections import deque


def reachable(n, step):
    seen = {0}
    todo = deque(seen)
    while todo:
        mask = todo.popleft()
        for k in range(n - step):
            new = mask ^ (1 << k) ^ (1 << (k + step))
            if new not in seen:
                seen.add(new)
                todo.append(new)
    return seen


def construction(n, step, target):
    moves = []
    for start in range(min(n, step)):
        positions = [k for k in range(start, n, step) if target & (1 << k)]
        if len(positions) % 2:
            return None
        for a, b in zip(positions[::2], positions[1::2]):
            moves.extend((k, k + step) for k in range(a, b, step))
    return moves


def simulate(moves):
    mask = 0
    for a, b in moves:
        mask ^= (1 << a) ^ (1 << b)
    return mask


if __name__ == '__main__':
    checked = 0
    for n in range(1, 11):
        for step in [1, 2]:
            seen = reachable(n, step)
            for mask in range(1 << n):
                moves = construction(n, step, mask)
                assert (moves is not None) == (mask in seen), (n, step, mask)
                if moves is not None:
                    assert simulate(moves) == mask
                checked += 1
    for target, moves in [
        ([2, 5], [(2, 3), (3, 4), (4, 5)]),
        ([1, 4, 6, 7], [(1, 3), (3, 5), (5, 7), (4, 6)]),
        ([2, 3, 6, 7], [(2, 4), (4, 6), (3, 5), (5, 7)]),
    ]:
        assert simulate([(a - 1, b - 1) for a, b in moves]) == sum(1 << (k - 1) for k in target)
    for n, step, target in [(6, 1, [1, 3, 6]), (8, 2, [3, 4]), (8, 2, [1, 3, 5, 8])]:
        assert sum(1 << (k - 1) for k in target) not in reachable(n, step)
    print(f'{checked} targets checked, printed examples verified')
