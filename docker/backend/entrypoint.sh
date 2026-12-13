#!/bin/sh
set -e

. /run/secrets/backend/backend.env

# create or update tables (db is already healthy thanks to depends_on)
python manage.py migrate --noinput

# create the admin account if it does not exist yet
if [ -n "$DJANGO_SUPERUSER_USERNAME" ] && [ -n "$DJANGO_SUPERUSER_PASSWORD" ]; then
    python manage.py shell -c "
import os
from django.contrib.auth import get_user_model
User = get_user_model()
name = os.environ['DJANGO_SUPERUSER_USERNAME']
if not User.objects.filter(username=name).exists():
    User.objects.create_superuser(name, os.environ.get('DJANGO_SUPERUSER_EMAIL', ''), os.environ['DJANGO_SUPERUSER_PASSWORD'])
    print('Superuser created:', name)
"
fi

# copy admin and swagger static files to the volume shared with nginx
python manage.py collectstatic --noinput

# daphne is an ASGI server, so websockets will work on it later
exec daphne -b 0.0.0.0 -p 8000 config.asgi:application
