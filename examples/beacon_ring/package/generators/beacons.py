"""One seed on stdin, one legal ring on stdout."""
from random import Random


def generate(seed):
    boundaries = {1: "11111", 2: "101", 3: "0", 4: "1", 5: "11000111"}
    if seed in boundaries:
        return boundaries[seed]
    rng = Random(seed)
    return "".join(rng.choice("01") for _ in range(rng.randint(2, 64)))


if __name__ == "__main__":
    lights = generate(int(input()))
    print(len(lights))
    print(lights)
