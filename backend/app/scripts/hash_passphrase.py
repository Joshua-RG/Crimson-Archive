"""CLI utility to generate an Argon2id hash for ADMIN_PASSPHRASE_HASH."""

import argparse
import getpass
import sys

from app.core.security import hash_passphrase

MIN_PASSPHRASE_LENGTH = 8


def _parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Generate an Argon2id hash for Crimson Archive admin edit lock.",
    )
    parser.add_argument(
        "--passphrase",
        type=str,
        default=None,
        help="Optional passphrase argument. If omitted, prompts securely without echoing.",
    )
    return parser.parse_args()


def main() -> int:
    args = _parse_args()
    passphrase = args.passphrase
    if passphrase is None:
        passphrase = getpass.getpass("Admin passphrase: ")
        confirmation = getpass.getpass("Confirm passphrase: ")
        if passphrase != confirmation:
            print("Error: passphrases do not match.", file=sys.stderr)
            return 1

    if len(passphrase) < MIN_PASSPHRASE_LENGTH:
        print(
            f"Error: passphrase must be at least {MIN_PASSPHRASE_LENGTH} characters long.",
            file=sys.stderr,
        )
        return 1

    hashed = hash_passphrase(passphrase)
    # Single quotes prevent Docker Compose env_file from interpolating $ segments in Argon2id.
    print(f"ADMIN_PASSPHRASE_HASH='{hashed}'")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
