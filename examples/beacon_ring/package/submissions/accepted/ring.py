def longest_run(lights):
    """Walk two laps so even a run across the join appears in one piece."""
    best = current = 0
    for light in lights * 2:
        current = current + 1 if light == "1" else 0
        best = max(best, current)
    return min(best, len(lights))


if __name__ == "__main__":
    n = int(input())
    print(longest_run(input()))
