"""Explicitly archive a completed export to a private S3 bucket."""

import argparse
import hashlib
from pathlib import Path


def archive(client, path, bucket):
    if path.name != "cleaned.csv" or path.is_symlink():
        raise ValueError("Select the completed cleaned.csv export")
    with path.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
        stream.seek(0)
        key = f"rowforge/{digest}/cleaned.csv"
        client.upload_fileobj(
            stream,
            bucket,
            key,
            ExtraArgs={
                "ServerSideEncryption": "AES256",
                "ChecksumAlgorithm": "SHA256",
                "ContentType": "text/csv",
            },
        )
        return key


if __name__ == "__main__":
    import boto3

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    parser.add_argument("bucket")
    args = parser.parse_args()
    print(archive(boto3.client("s3"), args.file, args.bucket))
