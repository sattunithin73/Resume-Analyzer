# ResumeAI deployment checklist

Use Python 3.13 and requirements.txt. Run the local tests described in README.md first. The development server is for loopback use only.

1. Configure a private PostgreSQL database and Redis broker. Set DJANGO_SETTINGS_MODULE=core.production for both WSGI and Celery. Supply SECRET_KEY (random, at least 50 characters), ALLOWED_HOSTS (comma-separated hostnames), DB_NAME, DB_USER, DB_PASSWORD, DB_HOST, DB_PORT, REDIS_URL and no external model key via the environment. Keep DEBUG=False.
2. Back up the database and files. For an existing installation compare tables against resumes/migrations/0001_initial.py before considering migrate --fake-initial. Review legacy admin accounts and rotate credentials. Legacy rows without an owner remain inaccessible through the workspace until manually assigned to verified owners.
3. Run python manage.py migrate, python manage.py collectstatic --noinput, python manage.py check --deploy and create an administrator explicitly if needed. Review warnings before release.
4. Serve core.wsgi:application using a production WSGI server with HTTPS. If TLS terminates at a proxy configure Django to recognize HTTPS only from a trusted proxy that strips client-supplied forwarding headers. Serve staticfiles separately. Never publish media or the project root.
5. Start celery -A core worker -l INFO on Linux with access to the same private media directory and settings. Verify queue processing with a synthetic PDF and test deletion.
6. Before public access enforce upload limits, worker resource limits, a retention and cleanup policy, shared rate limits on login, signup, guest uploads and chat, and model concurrency limits. The in-process chat limiter alone is insufficient for public traffic. Verify backups, access isolation and local coaching consent in staging.

No public deployment is included in the local setup.

For coaching, provision the local model in a separate supervised process on the same host and keep port 8031 private. On Windows x64 use setup-coach.ps1 and run python local_coach.py --model-only. Other platforms need the equivalent llama-server binary, model, alias and token configuration. Start the model before Django. Never expose the token file or the model API publicly.
