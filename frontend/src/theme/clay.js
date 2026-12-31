import { Platform } from 'react-native';

export const CLAY = {
  bg: '#E8F2EE',
  surface: '#F8FCFA',
  surfaceSoft: '#EFF7F4',
  recessed: '#DFECE7',
  primary: '#11997E',
  primaryLight: '#2EBA9E',
  primaryLip: '#0B6E5A',
  accent: '#F59E0B',
  accentSoft: '#FEF3C7',
  accentText: '#92400E',
  blueSoft: '#DBEAFE',
  blueText: '#1E40AF',
  greenSoft: '#DCFCE7',
  greenText: '#166534',
  coral: '#E05252',
  coralLip: '#B03434',
  coralSoft: '#FEE2E2',
  coralText: '#991B1B',
  text: '#132A24',
  textMuted: '#5C746D',
  borderLight: 'rgba(255, 255, 255, 0.95)',
  bevelBottom: '#C9DBD4',
  bevelRight: '#D3E3DD',
  shadowColor: '#6D9185',
};

export const STATUS_COLORS = {
  open: { bg: CLAY.greenSoft, text: CLAY.greenText, label: 'Open' },
  assigned: { bg: CLAY.blueSoft, text: CLAY.blueText, label: 'Helper Selected' },
  completed: { bg: CLAY.accentSoft, text: CLAY.accentText, label: 'Completed' },
  closed: { bg: '#E5E7EB', text: '#374151', label: 'Closed' },
  cancelled: { bg: CLAY.coralSoft, text: CLAY.coralText, label: 'Cancelled' },
  pending: { bg: CLAY.accentSoft, text: CLAY.accentText, label: 'Pending' },
  accepted: { bg: CLAY.greenSoft, text: CLAY.greenText, label: 'Accepted' },
  declined: { bg: CLAY.coralSoft, text: CLAY.coralText, label: 'Declined' },
  withdrawn: { bg: '#E5E7EB', text: '#4B5563', label: 'Withdrawn' },
};

export const clayShadow = (elevation = 8) =>
  Platform.select({
    web: {
      boxShadow:
        '0 10px 22px rgba(109, 145, 133, 0.22), inset 2px 3px 6px rgba(255, 255, 255, 0.95)',
    },
    default: {
      shadowColor: CLAY.shadowColor,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.22,
      shadowRadius: 14,
      elevation,
    },
  });
