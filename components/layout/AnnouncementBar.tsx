'use client';

import { useEffect, useState } from 'react';

const WELCOME = '🚚 Fast delivery in Ghent | Authentic Indian groceries | Fresh products available every weekend';
const LEAST_SECONDS = 2;

export type Announcement = { is_active?: boolean; message?: string; speed?: number; link_url?: string; link_text?: string };

/** The messages at the top, separated by "|" in the admin. They follow each other in the same place. `speed`: seconds for one round. */
export default function AnnouncementBar({ announcement }: { announcement: Announcement | null }) {
  const text = announcement?.message || WELCOME;
  const messages = text.split('|').map((message) => message.trim()).filter(Boolean);
  const count = messages.length;
  const wait = Math.max(LEAST_SECONDS, (announcement?.speed || 20) / Math.max(count, 1)) * 1000;
  const [shown, setShown] = useState(0);
  const [isHeld, setIsHeld] = useState(false);

  useEffect(() => {
    if (count < 2 || isHeld) return;
    const timer = setInterval(() => setShown((now) => (now + 1) % count), wait);
    return () => clearInterval(timer);
  }, [count, isHeld, wait]);

  if (announcement?.is_active === false || !count) return null;
  return (
    <div
      role="region"
      aria-label="Announcements"
      className="announcement-bar bg-[#173A00]"
      onMouseEnter={() => setIsHeld(true)}
      onMouseLeave={() => setIsHeld(false)}
      onFocus={() => setIsHeld(true)}
      onBlur={() => setIsHeld(false)}
    >
      {/* Read aloud once as a whole, instead of again at every change. */}
      <p className="sr-only">{messages.join('. ')}</p>
      <div className="announcement-messages" aria-hidden="true">
        {messages.map((message, index) => (
          <span key={index} className="announcement-message" data-shown={index === shown % count}>{message}</span>
        ))}
      </div>
      {announcement?.link_url && announcement.link_text && <a href={announcement.link_url} className="announcement-link">{announcement.link_text}</a>}
    </div>
  );
}
