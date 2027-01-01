#!/bin/sh
set -eu
umask 077
: "${DATABASE_URL:?Impostare DATABASE_URL nell’ambiente del processo di backup}"
backup_dir=${1:?Indicare la directory di destinazione del backup}
mkdir -p "$backup_dir"
backup_file="$backup_dir/victoria-$(date -u +%Y%m%dT%H%M%SZ).dump"
pg_dump --dbname="$DATABASE_URL" --format=custom --no-owner --file="$backup_file"
printf 'Backup database completato: %s\n' "$backup_file"
