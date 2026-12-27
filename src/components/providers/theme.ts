'use client';

import { Plus_Jakarta_Sans } from 'next/font/google';
import { createTheme, type ThemeOptions } from '@mui/material/styles';
import type {} from '@mui/x-data-grid/themeAugmentation';

const adminFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

export const ADMIN_FONT_FAMILY = `${adminFont.style.fontFamily}, system-ui, sans-serif`;

const FLOOR = '#7e1d17';
const KUMKUM = '#a8231b';
const RICE = '#fff6e6';
const TURMERIC = '#f4b81c';
const LEAF = '#1e5a3c';
const INK = '#2b1714';
const PAPER = '#fffcf7';
const EDGE = '#ebdcc6';

const TITLE_FONT = 'var(--font-title), Georgia, serif';
const heading = { fontFamily: TITLE_FONT, fontWeight: 600, lineHeight: 1.2 };

const shop: ThemeOptions = {
  // The same widths as Tailwind in globals.css.
  breakpoints: { values: { xs: 0, sm: 640, md: 704, lg: 1024, xl: 1280 } },
  palette: {
    primary: { main: KUMKUM, dark: FLOOR, light: '#c9574f', contrastText: RICE },
    secondary: { main: TURMERIC, dark: '#d79d0a', light: '#f8cf63', contrastText: INK },
    success: { main: LEAF, contrastText: RICE },
    error: { main: '#c62828' },
    text: { primary: INK, secondary: 'rgb(43 23 20 / 0.75)' },
    background: { default: PAPER, paper: '#fff' },
    divider: EDGE,
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: 'var(--font-text), "Noto Sans Telugu", system-ui, sans-serif',
    h1: { ...heading, fontSize: 'clamp(1.75rem, 1.35rem + 1.8vw, 3rem)', lineHeight: 1.12 },
    h2: { ...heading, fontSize: 'clamp(1.5rem, 1.25rem + 1vw, 2.25rem)' },
    h3: { ...heading, fontSize: 'clamp(1.25rem, 1.15rem + 0.45vw, 1.55rem)' },
    h4: { ...heading, fontSize: '1.75rem' },
    h5: { ...heading, fontSize: '1.4rem' },
    h6: { ...heading, fontSize: '1.2rem' },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    // The same ring as everything else in globals.css. Material UI takes it away.
    MuiButtonBase: {
      styleOverrides: {
        root: { '&.Mui-focusVisible': { outline: '3px solid var(--focus, var(--kumkum))', outlineOffset: 2 } },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 999, whiteSpace: 'nowrap' },
      },
      variants: [
        // Big enough for a thumb. "small" is for tables in the dashboard.
        { props: { size: 'medium' }, style: { minHeight: 44, paddingInline: 22, fontSize: '1rem' } },
        { props: { size: 'large' }, style: { minHeight: 50, paddingInline: 28, fontSize: '1.0625rem' } },
        { props: { variant: 'outlined' }, style: { borderWidth: 2 } },
      ],
    },
    MuiIconButton: {
      variants: [{ props: { size: 'medium' }, style: { width: 44, height: 44 } }],
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: { root: { borderRadius: 24 } },
    },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 24 } } },
    MuiDialogTitle: { styleOverrides: { root: { fontFamily: TITLE_FONT, fontWeight: 600, fontSize: '1.4rem' } } },
    MuiTextField: { defaultProps: { fullWidth: true } },
    // Text smaller than 16px in a field would make an iPhone zoom in.
    MuiInputBase: { styleOverrides: { input: { fontSize: '1rem' } } },
    MuiOutlinedInput: { styleOverrides: { root: { backgroundColor: '#fff' } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiAccordion: { defaultProps: { disableGutters: true, elevation: 0 } },
    MuiTooltip: { defaultProps: { arrow: true } },
    MuiTableCell: { styleOverrides: { head: { fontWeight: 700 } } },
    MuiDataGrid: {
      styleOverrides: { root: { borderRadius: 20, backgroundColor: '#fff', '--DataGrid-t-color-border-base': EDGE } },
    },
  },
};

/** Material UI in the colours and letters of our shop. The same colours are in globals.css. */
const theme = createTheme(shop);

const ADMIN_RADIUS = 6;
const square = { styleOverrides: { root: { borderRadius: ADMIN_RADIUS } } };
// Smaller than in the shop, but still 16px on phones, where an iPhone would zoom in otherwise.
const fieldText = { fontSize: '1rem', '@media (min-width: 704px)': { fontSize: '0.875rem' } };

const adminHeading = { fontFamily: ADMIN_FONT_FAMILY, fontWeight: 700, lineHeight: 1.2 };

/** The same colours for the admin pages, with Plus Jakarta Sans, small corners and crisp spacing. */
export const adminTheme = createTheme({
  ...shop,
  spacing: 8,
  shape: { borderRadius: ADMIN_RADIUS },
  typography: {
    ...shop.typography,
    fontFamily: ADMIN_FONT_FAMILY,
    h1: { ...adminHeading, fontSize: 'clamp(1.75rem, 1.35rem + 1.8vw, 2.5rem)' },
    h2: { ...adminHeading, fontSize: 'clamp(1.4rem, 1.2rem + 1vw, 2rem)' },
    h3: { ...adminHeading, fontSize: 'clamp(1.2rem, 1.1rem + 0.45vw, 1.45rem)' },
    h4: { ...adminHeading, fontSize: '1.4rem' },
    h5: { ...adminHeading, fontSize: '1.2rem' },
    h6: { ...adminHeading, fontSize: '1.05rem' },
    body1: { fontFamily: ADMIN_FONT_FAMILY, fontSize: '0.9375rem' },
    body2: { fontFamily: ADMIN_FONT_FAMILY },
    button: { fontFamily: ADMIN_FONT_FAMILY, textTransform: 'none', fontWeight: 600 },
  },
  components: {
    ...shop.components,
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: ADMIN_RADIUS, whiteSpace: 'nowrap' } },
      variants: [
        { props: { size: 'small' }, style: { minHeight: 30, padding: '2px 10px' } },
        { props: { size: 'medium' }, style: { minHeight: 36, padding: '4px 18px', fontSize: '0.875rem' } },
        { props: { size: 'large' }, style: { minHeight: 40, padding: '6px 16px', fontSize: '0.9375rem' } },
      ],
    },
    MuiIconButton: {
      styleOverrides: { root: { borderRadius: ADMIN_RADIUS } },
      variants: [{ props: { size: 'medium' }, style: { width: 36, height: 36, padding: 6 } }],
    },
    MuiCard: { ...square, defaultProps: { variant: 'outlined' } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: ADMIN_RADIUS } } },
    MuiDialogTitle: {
      styleOverrides: { root: { fontFamily: ADMIN_FONT_FAMILY, fontWeight: 700, fontSize: '1.2rem', padding: '16px 20px' } },
    },
    MuiDialogContent: { styleOverrides: { root: { padding: '16px 20px' } } },
    MuiAvatar: square,
    MuiChip: { styleOverrides: { root: { borderRadius: ADMIN_RADIUS, fontWeight: 600, whiteSpace: 'nowrap' } } },
    MuiToggleButton: square,
    MuiTextField: { defaultProps: { fullWidth: true, size: 'small' } },
    MuiFormControl: { defaultProps: { size: 'small' } },
    MuiSelect: { defaultProps: { size: 'small' } },
    MuiAutocomplete: { defaultProps: { size: 'small' } },
    MuiInputBase: { styleOverrides: { root: fieldText, input: { fontSize: 'inherit' } } },
    MuiInputLabel: { styleOverrides: { root: fieldText } },
    MuiFormHelperText: { styleOverrides: { root: { marginTop: 2, marginInline: 2 } } },
    MuiTabs: { styleOverrides: { root: { minHeight: 38 } } },
    MuiTab: { styleOverrides: { root: { minHeight: 38, padding: '6px 12px', whiteSpace: 'nowrap' } } },
    MuiAlert: { styleOverrides: { root: { padding: '2px 12px' } } },
    MuiTableContainer: {
      styleOverrides: {
        root: {
          border: `1px solid ${EDGE}`,
          borderRadius: 8,
          backgroundColor: '#fff',
          overflowX: 'auto',
        },
      },
    },
    MuiDataGrid: {
      defaultProps: { density: 'compact' },
      styleOverrides: {
        root: {
          border: `1px solid ${EDGE}`,
          borderRadius: 8,
          overflow: 'hidden',
          backgroundColor: '#fff',
          '--DataGrid-t-color-border-base': EDGE,
        },
        cell: {
          paddingInline: 14,
          display: 'flex',
          alignItems: 'center',
          '&.MuiDataGrid-cellCheckbox': { paddingInline: 0, justifyContent: 'center' },
          '&:focus, &:focus-within': { outline: 'none' },
        },
        columnHeader: {
          paddingInline: 14,
          '&.MuiDataGrid-columnHeaderCheckbox': { paddingInline: 0, justifyContent: 'center' },
          '&:focus, &:focus-within': { outline: 'none' },
        },
        columnHeaderTitle: {
          fontWeight: 700,
          whiteSpace: 'nowrap',
        },
      },
    },
  },
});

export default theme;
