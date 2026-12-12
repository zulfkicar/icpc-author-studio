#!/usr/bin/env python3
import re
import sys


def valid(data):
    case = re.fullmatch(rb"([1-9][0-9]{0,5})\r?\n([01]+)\r?\n", data)
    return bool(case and int(case[1]) == len(case[2]) <= 100_000)


if __name__ == "__main__":
    sys.exit(42 if valid(sys.stdin.buffer.read()) else 1)
