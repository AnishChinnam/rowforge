# One million rows across ten CSV files

Run `python -m scripts.scale` to regenerate the [local measurements and profile](scale.txt). The script generates ten 100,000-row inputs with distinct ID ranges, starts a process pool, validates email and numeric fields, trims cells and checks duplicates within each file. Both runs accepted 990,000 rows and rejected 10,000 malformed emails. SHA-256 matched across both clean and error outputs.

| Processes | Wall time | Rows per second |
|---|---:|---:|
| 1 | 5.946 s | 168,189 |
| 2 | 3.675 s | 272,127 |

This single local comparison includes pool startup and disk writes. It excludes file generation, hashing, HTTP, SQL and Redis. Warm caches may favor the second run. The separate profile on one file identifies the processing loop and spreadsheet escaping as hotspots. Deduplication memory grows with unique rows per file. Cross-file deduplication would require a shared key index.

## Workers and archives

Use `docker compose up --build --scale worker=3` for three competing workers sharing SQL leases and a files volume on one host. The benchmark measures the cleaning function independently. Upload limits are unchanged.

For optional archival, install boto3 on Python 3.11+ and run `python -m rowforge.archive /path/to/cleaned.csv PRIVATE_BUCKET` only on a finished export you have permission to store. The uploader uses the AWS credential chain, requests server-side encryption and addresses exports by SHA-256. Use a private bucket with retention and permissions configured separately. The adapter test uses a fake client. Live S3 transfers have not been tested.
