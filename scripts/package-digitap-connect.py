"""Package only: no installation, configuration or network access."""
from pathlib import Path
from zipfile import ZipFile


def build_archive(root, output, members=None):
    source = Path(root) / "plugins/digitap-connect"
    with ZipFile(output, "w") as archive:
        for path in sorted(source.rglob("*")):
            if path.is_file():
                archive.write(path, str(path.relative_to(source)))
