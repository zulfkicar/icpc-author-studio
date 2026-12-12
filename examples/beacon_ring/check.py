"""Exercise the example from source. Optionally check a Studio ZIP without extracting it."""
import argparse
from hashlib import sha256
from itertools import product
import json
from pathlib import Path
import runpy
import subprocess
import sys
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent / "package"
REFERENCE = "submissions/accepted/ring.py"
WRONG = "submissions/wrong_answer/line.py"
VALIDATOR = "input_validators/validate.py"
GENERATOR = "generators/beacons.py"


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def oracle(lights):
    """Try each starting position, visiting each beacon at most once."""
    n = len(lights)
    best = 0
    for start in range(n):
        length = 0
        while length < n and lights[(start + length) % n] == "1":
            length += 1
        best = max(best, length)
    return best


def run(path, data, code=0):
    p = subprocess.run([sys.executable, "-I", str(ROOT / path)], input=data,
                       capture_output=True, timeout=5)
    require(p.returncode == code, f"{path} returned {p.returncode}, expected {code}")
    return p.stdout.replace(b"\r\n", b"\n")


def inspect_zip(path, cases):
    with ZipFile(path) as z:
        require(z.testzip() is None, "Archive integrity check failed")
        names = set(z.namelist())
        index = "problem_statement/manifest.json"
        manifest = json.loads(z.read(index))
        require(len(names) == len(z.namelist()), "Duplicate archive member")
        require(names == set(manifest["files"]) | {index}, "Unexpected or missing archive member")
        require(manifest["problem"]["name"] == "Beacon Ring", "Wrong problem")
        for name, digest in manifest["files"].items():
            require(sha256(z.read(name)).hexdigest() == digest, f"Hash mismatch: {name}")
        require(z.read("problem.pdf").startswith(b"%PDF-"), "Missing statement PDF")
        for source in (REFERENCE, WRONG, VALIDATOR, GENERATOR):
            require(z.read(source) == (ROOT / source).read_bytes().replace(b"\r\n", b"\n"),
                    f"Source changed: {source}")
        require({n for n in names if n.endswith(".in")} == set(cases), "Expected sample plus seeds 1-5")
        require({n for n in names if n.endswith(".ans")} == {p[:-3] + ".ans" for p in cases},
                "Unexpected or missing answer file")
        for name, data in cases.items():
            require(z.read(name) == data, f"Unexpected input: {name}")
            answer = oracle(data.decode().splitlines()[1])
            require(z.read(name[:-3] + ".ans").split() == [str(answer).encode()], f"Wrong answer: {name}")
    print("ZIP OK: manifest, sources, PDF header and six independently checked input/answer pairs")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--zip", type=Path, help="Download from the exact five-seed walkthrough")
    args = parser.parse_args()
    reference = runpy.run_path(str(ROOT / REFERENCE))["longest_run"]
    wrong = runpy.run_path(str(ROOT / WRONG))["longest_run"]
    first = None
    tested = 0
    for size in range(1, 9):
        for bits in product("01", repeat=size):
            lights = "".join(bits)
            expected = oracle(lights)
            require(reference(lights) == expected, f"Reference failed: {lights}")
            if first is None and wrong(lights) != expected:
                first = lights
            tested += 1

    sample = (ROOT / "data/sample/01.in").read_bytes().replace(b"\r\n", b"\n")
    answer = (ROOT / "data/sample/01.ans").read_bytes().strip()
    require(run(REFERENCE, sample).strip() == run(WRONG, sample).strip() == answer == b"3", "Sample failed")
    print("Sample 00111010: both programs print 3")
    cases = {"data/sample/01.in": sample}
    for seed in range(1, 6):
        cases[f"data/secret/seed-{seed}.in"] = run(GENERATOR, f"{seed}\n".encode())
    for data in cases.values():
        run(VALIDATOR, data, 42)
        require(int(run(REFERENCE, data)) == oracle(data.decode().splitlines()[1]), "Case mismatch")
    for data in (b"0\n\n", b"4\n101\n", b"3\n1x1\n", b"3\n101\nextra\n"):
        run(VALIDATOR, data, 1)
    witness = cases["data/secret/seed-2.in"]
    require(first == "101" and witness == b"3\n101\n", "Unexpected shortest failure")
    got, expected = int(run(WRONG, witness)), int(run(REFERENCE, witness))
    require((got, expected) == (1, 2), "The wrong program must fail on seed 2")
    print(f"Seed 2 101: line.py prints {got}, ring.py prints {expected}")
    print(f"Reference agrees with the oracle on {tested} rings of lengths 1-8")
    if args.zip:
        inspect_zip(args.zip, cases)


if __name__ == "__main__":
    main()
