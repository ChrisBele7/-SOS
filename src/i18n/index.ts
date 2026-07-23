import { useSettingsStore, type Lang } from '@/store/useSettingsStore';

const el = {
  appName: 'Τεχνίτης SOS',
  tagline: 'Επείγουσες επισκευές σπιτιού',

  // common
  cancel: 'Άκυρο',
  save: 'Αποθήκευση',
  next: 'Επόμενο',
  submit: 'Υποβολή',
  loading: 'Φόρτωση…',
  retry: 'Δοκιμή ξανά',
  optional: 'προαιρετικό',
  confirm: 'Επιβεβαίωση',
  close: 'Κλείσιμο',

  // auth
  auth_welcome: 'Καλώς ήρθατε',
  auth_subtitle: 'Συνδεθείτε ή δημιουργήστε λογαριασμό',
  auth_email: 'Email',
  auth_password: 'Κωδικός',
  auth_login: 'Σύνδεση',
  auth_signup: 'Εγγραφή',
  auth_to_signup: 'Δεν έχετε λογαριασμό; Εγγραφή',
  auth_to_login: 'Έχετε ήδη λογαριασμό; Σύνδεση',
  auth_check_email: 'Ελέγξτε το email σας για επιβεβαίωση ή συνδεθείτε.',

  // role
  role_title: 'Πώς θα χρησιμοποιήσετε την εφαρμογή;',
  role_subtitle: 'Επιλέξτε ρόλο για να συνεχίσετε',
  role_client: 'Πελάτης',
  role_client_desc: 'Χρειάζομαι επισκευή τώρα',
  role_technician: 'Τεχνίτης',
  role_technician_desc: 'Προσφέρω υπηρεσίες επισκευής',
  role_continue: 'Συνέχεια',

  // tabs
  tab_home: 'Αρχική',
  tab_profile: 'Προφίλ',

  // categories
  cat_plumber: 'Υδραυλικός',
  cat_electrician: 'Ηλεκτρολόγος',
  cat_locksmith: 'Κλειδαράς',

  // statuses
  status_pending: 'Σε αναμονή',
  status_assigned: 'Ανατέθηκε',
  status_en_route: 'Καθ’ οδόν',
  status_in_progress: 'Σε εξέλιξη',
  status_completed: 'Ολοκληρώθηκε',
  status_cancelled: 'Ακυρώθηκε',

  // client home
  client_new_request: 'Νέο αίτημα SOS',
  client_recent: 'Πρόσφατα αιτήματα',
  client_no_jobs: 'Δεν υπάρχουν αιτήματα ακόμη.',
  client_active: 'Ενεργό αίτημα',

  // new job
  newjob_title: 'Νέο αίτημα',
  newjob_category: 'Κατηγορία',
  newjob_description: 'Περιγραφή',
  newjob_description_ph: 'Περιγράψτε το πρόβλημα…',
  newjob_photo: 'Φωτογραφία',
  newjob_add_photo: 'Προσθήκη φωτογραφίας',
  newjob_location: 'Τοποθεσία',
  newjob_pick_hint: 'Πατήστε στον χάρτη για να ορίσετε την τοποθεσία',
  newjob_address: 'Διεύθυνση',
  newjob_address_ph: 'π.χ. Ερμού 10, Αθήνα',
  newjob_estimate: 'Εκτιμώμενη τιμή',
  newjob_submit: 'Αποστολή αιτήματος',

  // tracking (client)
  track_title: 'Παρακολούθηση',
  track_pending_title: 'Αναζήτηση τεχνίτη…',
  track_pending_desc: 'Ειδοποιούμε κοντινούς διαθέσιμους τεχνίτες.',
  track_assigned_title: 'Βρέθηκε τεχνίτης!',
  track_veto_hint: 'Μπορείτε να ακυρώσετε και να βρείτε άλλον εντός του χρόνου.',
  track_veto_button: 'Ακύρωση – εύρεση άλλου',
  track_countdown: 'Οριστικοποίηση σε {s}s',
  track_finalized: 'Η ανάθεση οριστικοποιήθηκε.',
  track_enroute_title: 'Ο τεχνίτης έρχεται',
  track_inprogress_title: 'Εργασία σε εξέλιξη',
  track_completed_title: 'Η εργασία ολοκληρώθηκε',
  track_rate: 'Βαθμολογήστε τον τεχνίτη',
  track_review_ph: 'Αφήστε σχόλιο (προαιρετικό)…',
  track_submit_review: 'Υποβολή αξιολόγησης',
  track_mark_paid: 'Σήμανση ως πληρωμένο',
  track_paid: 'Πληρώθηκε',
  track_cancel_request: 'Ακύρωση αιτήματος',
  track_rating: 'Βαθμολογία',
  track_jobs_done: 'εργασίες',
  track_review_thanks: 'Ευχαριστούμε για την αξιολόγηση!',

  // technician home
  tech_availability: 'Διαθεσιμότητα',
  tech_available: 'Διαθέσιμος',
  tech_unavailable: 'Μη διαθέσιμος',
  tech_locked: 'Κλειδωμένο κατά τη διάρκεια ενεργής εργασίας',
  tech_nearby: 'Κοντινές εργασίες',
  tech_no_nearby: 'Καμία κοντινή εργασία αυτή τη στιγμή.',
  tech_active_job: 'Τρέχουσα εργασία',
  tech_view: 'Προβολή',
  tech_go_available: 'Ενεργοποιήστε τη διαθεσιμότητα για να δείτε εργασίες.',

  // job detail (tech)
  detail_title: 'Λεπτομέρειες εργασίας',
  detail_category: 'Κατηγορία',
  detail_description: 'Περιγραφή',
  detail_location: 'Τοποθεσία',
  detail_accept: 'Αποδοχή',
  detail_decline: 'Απόρριψη',
  detail_enroute: 'Ξεκίνησα (καθ’ οδόν)',
  detail_inprogress: 'Έναρξη εργασίας',
  detail_complete: 'Ολοκλήρωση',
  detail_completion_notes: 'Σημειώσεις ολοκλήρωσης',
  detail_completion_notes_ph: 'Τι έγινε…',
  detail_completion_photo: 'Φωτογραφία ολοκλήρωσης',
  detail_release: 'Απελευθέρωση εργασίας',
  detail_release_reason_ph: 'Αιτιολογία (υποχρεωτικό)…',
  detail_release_warning:
    'Η απελευθέρωση επιβάλλει ποινή και ξαναδίνει την εργασία σε άλλους.',
  detail_release_confirm: 'Επιβεβαίωση απελευθέρωσης',
  detail_no_active: 'Δεν έχετε ενεργή εργασία.',

  // onboarding
  onb_title: 'Στοιχεία τεχνίτη',
  onb_subtitle: 'Συμπληρώστε το προφίλ σας για να ξεκινήσετε',
  onb_categories: 'Ειδικότητες',
  onb_rate: 'Ωριαία χρέωση (€)',
  onb_rate_ph: 'π.χ. 40',
  onb_radius: 'Ακτίνα εξυπηρέτησης (χλμ)',
  onb_area: 'Περιοχή εξυπηρέτησης',
  onb_area_hint: 'Πατήστε στον χάρτη για να ορίσετε το κέντρο',
  onb_finish: 'Ολοκλήρωση',

  // profile
  profile_title: 'Προφίλ',
  profile_name: 'Ονοματεπώνυμο',
  profile_phone: 'Τηλέφωνο',
  profile_role: 'Ρόλος',
  profile_signout: 'Αποσύνδεση',
  profile_language: 'Γλώσσα',
  profile_saved: 'Το προφίλ αποθηκεύτηκε',
  profile_penalties: 'Ποινές',
  profile_completed: 'Ολοκληρωμένες',
  profile_rating: 'Βαθμολογία',
  profile_change_photo: 'Αλλαγή φωτογραφίας',

  err_generic: 'Κάτι πήγε στραβά.',
};

const en: Record<keyof typeof el, string> = {
  appName: 'Τεχνίτης SOS',
  tagline: 'On-demand emergency home repairs',

  cancel: 'Cancel',
  save: 'Save',
  next: 'Next',
  submit: 'Submit',
  loading: 'Loading…',
  retry: 'Retry',
  optional: 'optional',
  confirm: 'Confirm',
  close: 'Close',

  auth_welcome: 'Welcome',
  auth_subtitle: 'Sign in or create an account',
  auth_email: 'Email',
  auth_password: 'Password',
  auth_login: 'Log in',
  auth_signup: 'Sign up',
  auth_to_signup: "No account? Sign up",
  auth_to_login: 'Already have an account? Log in',
  auth_check_email: 'Check your email to confirm, or sign in.',

  role_title: 'How will you use the app?',
  role_subtitle: 'Choose a role to continue',
  role_client: 'Client',
  role_client_desc: 'I need a repair now',
  role_technician: 'Technician',
  role_technician_desc: 'I offer repair services',
  role_continue: 'Continue',

  tab_home: 'Home',
  tab_profile: 'Profile',

  cat_plumber: 'Plumber',
  cat_electrician: 'Electrician',
  cat_locksmith: 'Locksmith',

  status_pending: 'Pending',
  status_assigned: 'Assigned',
  status_en_route: 'En route',
  status_in_progress: 'In progress',
  status_completed: 'Completed',
  status_cancelled: 'Cancelled',

  client_new_request: 'New SOS request',
  client_recent: 'Recent requests',
  client_no_jobs: 'No requests yet.',
  client_active: 'Active request',

  newjob_title: 'New request',
  newjob_category: 'Category',
  newjob_description: 'Description',
  newjob_description_ph: 'Describe the problem…',
  newjob_photo: 'Photo',
  newjob_add_photo: 'Add photo',
  newjob_location: 'Location',
  newjob_pick_hint: 'Tap the map to set the location',
  newjob_address: 'Address',
  newjob_address_ph: 'e.g. Ermou 10, Athens',
  newjob_estimate: 'Estimated price',
  newjob_submit: 'Send request',

  track_title: 'Tracking',
  track_pending_title: 'Finding a technician…',
  track_pending_desc: 'Notifying nearby available technicians.',
  track_assigned_title: 'Technician found!',
  track_veto_hint: 'You can cancel and find another within the window.',
  track_veto_button: 'Cancel – find another',
  track_countdown: 'Finalizing in {s}s',
  track_finalized: 'Assignment finalized.',
  track_enroute_title: 'Technician on the way',
  track_inprogress_title: 'Work in progress',
  track_completed_title: 'Job completed',
  track_rate: 'Rate the technician',
  track_review_ph: 'Leave a comment (optional)…',
  track_submit_review: 'Submit review',
  track_mark_paid: 'Mark as paid',
  track_paid: 'Paid',
  track_cancel_request: 'Cancel request',
  track_rating: 'Rating',
  track_jobs_done: 'jobs',
  track_review_thanks: 'Thanks for your review!',

  tech_availability: 'Availability',
  tech_available: 'Available',
  tech_unavailable: 'Unavailable',
  tech_locked: 'Locked during an active job',
  tech_nearby: 'Nearby jobs',
  tech_no_nearby: 'No nearby jobs right now.',
  tech_active_job: 'Current job',
  tech_view: 'View',
  tech_go_available: 'Turn availability on to see jobs.',

  detail_title: 'Job details',
  detail_category: 'Category',
  detail_description: 'Description',
  detail_location: 'Location',
  detail_accept: 'Accept',
  detail_decline: 'Decline',
  detail_enroute: "I'm on my way (en route)",
  detail_inprogress: 'Start work',
  detail_complete: 'Complete',
  detail_completion_notes: 'Completion notes',
  detail_completion_notes_ph: 'What was done…',
  detail_completion_photo: 'Completion photo',
  detail_release: 'Release job',
  detail_release_reason_ph: 'Reason (required)…',
  detail_release_warning:
    'Releasing applies a penalty and re-broadcasts the job to others.',
  detail_release_confirm: 'Confirm release',
  detail_no_active: 'You have no active job.',

  onb_title: 'Technician details',
  onb_subtitle: 'Complete your profile to get started',
  onb_categories: 'Trades',
  onb_rate: 'Hourly rate (€)',
  onb_rate_ph: 'e.g. 40',
  onb_radius: 'Service radius (km)',
  onb_area: 'Service area',
  onb_area_hint: 'Tap the map to set the center',
  onb_finish: 'Finish',

  profile_title: 'Profile',
  profile_name: 'Full name',
  profile_phone: 'Phone',
  profile_role: 'Role',
  profile_signout: 'Sign out',
  profile_language: 'Language',
  profile_saved: 'Profile saved',
  profile_penalties: 'Penalties',
  profile_completed: 'Completed',
  profile_rating: 'Rating',
  profile_change_photo: 'Change photo',

  err_generic: 'Something went wrong.',
};

const dict: Record<Lang, Record<keyof typeof el, string>> = { el, en };

export type TransKey = keyof typeof el;

export function translate(
  lang: Lang,
  key: TransKey,
  vars?: Record<string, string | number>
): string {
  let str = dict[lang][key] ?? dict.en[key] ?? String(key);
  if (vars) {
    for (const k of Object.keys(vars)) {
      str = str.replace(`{${k}}`, String(vars[k]));
    }
  }
  return str;
}

/** Hook returning a translate function bound to the current language. */
export function useT() {
  const lang = useSettingsStore((s) => s.lang);
  return (key: TransKey, vars?: Record<string, string | number>) =>
    translate(lang, key, vars);
}
