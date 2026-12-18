/**
 * Трек по умолчанию. Лежит в public/audio и отдаётся статикой с того же
 * домена, поэтому iOS запускает его внутри тапа по конверту без блокировок.
 * Если файл недоступен, InviteExperience сам уходит на синтезированную мелодию.
 */
export const DEFAULT_TRACK_URL = '/audio/default.mp3';
export const DEFAULT_TRACK_LABEL = 'Наш трек';
