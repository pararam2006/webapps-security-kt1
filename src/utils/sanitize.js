import { escape } from 'lodash';

export function sanitize(str) {
    return escape(String(str));
}