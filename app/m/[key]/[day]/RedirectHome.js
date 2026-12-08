'use client';
import { useEffect } from 'react';

// Μεταφορά στην αρχική με ανοιχτή την ταινία (χωρίς νέα εγγραφή στο ιστορικό του browser).
export default function RedirectHome({ to }) {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);
  return null;
}
