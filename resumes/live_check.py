"""Offline smoke test with local Qwen. Run python -m resumes.live_check from the project root."""
import os
import time
import django
from django.conf import settings
from django.core.management import call_command
from django.test import Client


def main():
    os.environ['DJANGO_SETTINGS_MODULE'] = 'core.local'
    settings.DATABASES['default']['NAME'] = ':memory:'
    django.setup()
    call_command('migrate', verbosity=0)
    client = Client(enforce_csrf_checks=True, HTTP_HOST='localhost')
    client.get('/')
    csrf = dict(HTTP_X_CSRFTOKEN=client.cookies[settings.CSRF_COOKIE_NAME].value)
    report = client.post('/sample/', **csrf).url
    endpoint = '/api/resumes/' + report.split('/')[2] + '/chat/'
    questions = [
        'Explain my score and name both missing keywords in under 60 words.',
        'Rewrite my strongest bullet in one line.',
        'Start a mock interview.',
        'I built a Django dashboard for 500 users. Give feedback and ask one follow-up.',
        'Draft a cover letter in under 100 words.',
        'Build a 4-week learning plan in under 100 words.',
    ]
    answers = []
    for question in questions:
        start = time.monotonic()
        response = client.post(endpoint, {'message':question,'consent':True},
                               content_type='application/json', **csrf)
        print(response.status_code, round(time.monotonic()-start,1), response.content.decode('utf8').encode('ascii','replace').decode(), flush=True)
        if response.status_code != 200 or not response.json().get('answer'):
            raise SystemExit(1)
        answers.append(response.json()['answer'])
    score, bullet, interview, feedback, letter, plan = answers
    checks = {
        'score': all(term in score.lower() for term in ('83/100','redis','docker')),
        'rewrite': '500' in bullet and '30%' in bullet,
        'interview': interview.endswith('?') and interview.count('?') == 1,
        'feedback': feedback.count('?') == 1 and len(feedback) > 35,
        'letter': 'Dear Hiring Manager' in letter and '500' in letter and 'XYZ' not in letter,
        'plan': all(f'Week {n}:' in plan for n in range(1,5)),
    }
    print(checks)
    if not all(checks.values()):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
