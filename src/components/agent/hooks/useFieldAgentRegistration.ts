// src/components/agent/hooks/useFieldAgentRegistration.ts
//
// Extracted from FieldAgentApp.tsx -- see useFieldAgentGps.ts for
// context. Owns the single-spaza onboarding form, its offline-queued
// submission, and its IndexedDB draft persistence (survives a reload
// mid-shift). `recordingField`/dictation is carried over exactly as it
// was in the original file -- it is not currently wired into any
// rendered form field (FieldOnboardTab doesn't receive
// businessDescription/contactNotes as props either, in the original),
// so it's pre-existing orphaned functionality, not something this
// structural split should quietly remove or "fix".
import React, { useEffect, useState } from 'react';
import { offlineFirstEngine } from '../../../lib/offline-first';
import {
  saveDraftRegistrationForm,
  loadDraftRegistrationForm,
  clearDraftRegistrationForm,
} from '../../../lib/offline/field-agent-db';
import { validateRegistrationForm } from '../../../lib/validation/field-agent-validation';
import type { FieldAgentGps } from './useFieldAgentGps';

export interface OnboardedSpazaEntry {
  ownerName: string;
  businessName: string;
  phone: string;
  area: string;
  businessDescription: string;
  contactNotes: string;
  gps?: FieldAgentGps;
  date: string;
  status: string;
}

export function useFieldAgentRegistration({
  area,
  setArea,
  currentGps,
  onTriggerNotification,
  onRegistered,
}: {
  area: string;
  setArea: (area: string) => void;
  currentGps: FieldAgentGps;
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
  onRegistered: (entry: OnboardedSpazaEntry) => void;
}) {
  const [ownerName, setOwnerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [contactNotes, setContactNotes] = useState('');
  const [onboardSuccess, setOnboardSuccess] = useState(false);

  // Voice dictation state -- see file header comment.
  const [recordingField, setRecordingField] = useState<'description' | 'notes' | null>(null);
  const dictationIntervalRef = React.useRef<any>(null);

  // 1. Initial load of any draft left from a previous session.
  useEffect(() => {
    let isMounted = true;
    loadDraftRegistrationForm().then(saved => {
      if (isMounted && saved) {
        if (saved.ownerName) setOwnerName(saved.ownerName);
        if (saved.businessName) setBusinessName(saved.businessName);
        if (saved.phone) setPhone(saved.phone);
        if (saved.area) setArea(saved.area);
        if (saved.businessDescription) setBusinessDescription(saved.businessDescription);
        if (saved.contactNotes) setContactNotes(saved.contactNotes);
      }
    }).catch(() => {});
    return () => { isMounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Persist the in-progress draft on every change.
  useEffect(() => {
    if (ownerName || businessName || phone || businessDescription || contactNotes) {
      saveDraftRegistrationForm({
        ownerName,
        businessName,
        phone,
        selectedSector: 'Spaza & Grocery',
        area,
        businessDescription,
        contactNotes,
      }).catch(() => {});
    }
  }, [ownerName, businessName, phone, area, businessDescription, contactNotes]);

  // Cleanup the dictation typewriter-fallback timer on unmount.
  useEffect(() => {
    return () => {
      if (dictationIntervalRef.current) clearInterval(dictationIntervalRef.current);
    };
  }, []);

  const startDictation = (field: 'description' | 'notes') => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setRecordingField(field);
      if (onTriggerNotification) {
        onTriggerNotification('Speech API not supported in this environment. Launching offline voice-typing simulator...', 'info');
      }

      const phrases = field === 'description'
        ? [
            'A fast-growing container spaza shop in Gugulethu NY 115 selling bulk maize, sunflower oil, and daily essentials.',
            'Family-run retail spaza with high turnover. Ready to join collective bargaining pools for cheaper rice and flour.',
            'Co-op styled trader specializing in bakery goods, bread distribution, and neighborhood logistics splits.',
          ]
        : [
            'Owner prefers stock deliveries on Wednesday mornings and is highly responsive to collective buying SMS tips.',
            'Requires modern Speedpoint card payment terminal training. Relies heavily on WhatsApp orders.',
            'Interested in low-interest SEFA spaza scheme loans. Best contacted before 9 AM daily.',
          ];

      let index = 0;
      let typedText = '';
      const selectedPhrase = phrases[Math.floor(Math.random() * phrases.length)];
      const words = selectedPhrase.split(' ');

      const typeNextWord = () => {
        if (index < words.length) {
          typedText += (index === 0 ? '' : ' ') + words[index];
          if (field === 'description') {
            setBusinessDescription(typedText);
          } else {
            setContactNotes(typedText);
          }
          index++;
          dictationIntervalRef.current = window.setTimeout(typeNextWord, 350);
        } else {
          setRecordingField(null);
          if (onTriggerNotification) {
            onTriggerNotification('Dictation transcribed successfully!', 'success');
          }
        }
      };
      typeNextWord();
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-ZA';

      recognition.onstart = () => {
        setRecordingField(field);
        if (onTriggerNotification) {
          onTriggerNotification('Microphone active. Please dictate business details...', 'info');
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech API restriction in iframe. Initiating typewriter fallback...', event);
        setRecordingField(null);

        // Iframe / permission error fallback
        let index = 0;
        let typedText = '';
        const fallbackText = field === 'description'
          ? 'A container spaza shop specializing in daily staples, bread, and local procurement pools.'
          : 'Owner prefers stock drops on Tuesday afternoons. Highly interested in joining direct bulk supply channels.';
        const words = fallbackText.split(' ');

        setRecordingField(field);
        const typeFallbackWord = () => {
          if (index < words.length) {
            typedText += (index === 0 ? '' : ' ') + words[index];
            if (field === 'description') {
              setBusinessDescription(typedText);
            } else {
              setContactNotes(typedText);
            }
            index++;
            dictationIntervalRef.current = window.setTimeout(typeFallbackWord, 300);
          } else {
            setRecordingField(null);
            if (onTriggerNotification) {
              onTriggerNotification('Transcribed successfully (Sandbox Iframe Fallback)!', 'success');
            }
          }
        };
        typeFallbackWord();
      };

      recognition.onend = () => {
        setRecordingField(null);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (field === 'description') {
          setBusinessDescription(prev => (prev ? prev + ' ' + transcript : transcript));
        } else {
          setContactNotes(prev => (prev ? prev + ' ' + transcript : transcript));
        }
        if (onTriggerNotification) {
          onTriggerNotification('Dictation captured and transcribed!', 'success');
        }
      };

      recognition.start();
    } catch (e) {
      console.error('Dictation system initialization failed', e);
      setRecordingField(null);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    // Real-time validation check before enqueuing offline
    const validation = validateRegistrationForm({ ownerName, businessName, phone });
    if (!validation.isValid) {
      const firstErrorMsg = Object.values(validation.errors)[0] || 'Please complete all required fields with valid details';
      if (onTriggerNotification) {
        onTriggerNotification(`Validation Error: ${firstErrorMsg}`, 'alert');
      }
      return;
    }

    // Save offline using core engine with automatic GPS coordinates tag
    await offlineFirstEngine.queueAction('score', {
      ownerName,
      businessName,
      phone,
      area,
      businessDescription,
      contactNotes,
      gps: currentGps,
      status: 'new_registration',
    });

    onRegistered({
      ownerName,
      businessName,
      phone,
      area,
      businessDescription: businessDescription || 'No description provided',
      contactNotes: contactNotes || 'No additional notes',
      gps: currentGps,
      date: new Date().toLocaleDateString(),
      status: 'queued_sync',
    });

    setOnboardSuccess(true);
    setOwnerName('');
    setBusinessName('');
    setPhone('');
    setBusinessDescription('');
    setContactNotes('');

    // Clear saved draft registration form from IndexedDB
    await clearDraftRegistrationForm();

    if (onTriggerNotification) {
      onTriggerNotification(`Offline record saved! ${businessName} tagged at GPS (${currentGps.latitude}, ${currentGps.longitude}). Queue auto-syncing.`, 'success');
    }

    setTimeout(() => {
      setOnboardSuccess(false);
    }, 4000);
  };

  return {
    ownerName,
    setOwnerName,
    businessName,
    setBusinessName,
    phone,
    setPhone,
    businessDescription,
    setBusinessDescription,
    contactNotes,
    setContactNotes,
    onboardSuccess,
    recordingField,
    startDictation,
    handleRegister,
  };
}
