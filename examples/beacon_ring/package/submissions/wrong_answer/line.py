def longest_run(lights):
    best = current = 0
    for light in lights:
        current = current + 1 if light == "1" else 0
        best = max(best, current)
    return best


if __name__ == "__main__":
    n = int(input())
    print(longest_run(input()))
