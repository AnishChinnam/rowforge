import pytest

from rowforge.archive import archive


def test_export(tmp_path):
    class Client:
        def upload_fileobj(self, stream, bucket, key, ExtraArgs):
            assert stream.read() == b"id\n1\n"
            assert bucket == "sample" and ExtraArgs["ServerSideEncryption"] == "AES256"
            assert key.endswith("/cleaned.csv")

    path = tmp_path / "cleaned.csv"
    path.write_bytes(b"id\n1\n")
    assert archive(Client(), path, "sample").startswith("rowforge/")
    with pytest.raises(ValueError):
        archive(Client(), tmp_path / "errors.csv", "sample")
