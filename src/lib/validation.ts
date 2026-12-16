import { z } from 'zod';

export const searchSchema = z.object({
  query: z.string().trim().max(100, 'Search query must be 100 characters or fewer'),
});

export const locationSchema = z.object({
  city: z
    .string()
    .trim()
    .min(2, 'Enter a city or neighborhood name')
    .max(80, 'Location name is too long'),
});

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const signupSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(80, 'Full name must be 80 characters or fewer'),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    phone: z.string().trim().max(20, 'Enter a valid mobile number').optional(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const customerRegisterSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(80, 'Full name must be 80 characters or fewer'),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    phone: z
      .string()
      .trim()
      .refine((raw) => {
        const cleaned = raw.replace(/[\s\-()]/g, '');
        return /^(?:\+?91)?[6-9]\d{9}$|^\+\d{8,15}$|^\d{10,15}$/.test(cleaned);
      }, 'Enter a valid 10-digit mobile number or international number with +country code'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const qrTokenSchema = z
  .string()
  .trim()
  .min(4, 'Menu token is too short')
  .max(96, 'Menu token is too long')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Menu token contains unsupported characters');

export const reservationSchema = z.object({
  reservationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid date'),
  startTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Choose a valid seating time'),
  partySize: z.number().int().min(1, 'At least 1 guest').max(30, 'Maximum 30 guests'),
  tableId: z.string().uuid('Select an available table'),
  guestName: z.string().trim().min(2, 'Guest name is required').max(80),
  guestEmail: z.string().trim().email('Enter a valid email address'),
  guestPhone: z.string().trim().max(30).optional().or(z.literal('')),
  specialRequests: z.string().trim().max(400).optional().or(z.literal('')),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, 'Share at least a few words about your visit').max(800),
});

export const qrOrderSubmitSchema = z.object({
  guestName: z.string().trim().max(80).optional().or(z.literal('')),
  notes: z.string().trim().max(300).optional().or(z.literal('')),
});

export const restaurantFormSchema = z.object({
  name: z.string().trim().min(2, 'Restaurant name is required').max(100),
  cuisine: z.string().trim().min(2, 'Cuisine is required').max(60),
  city: z.string().trim().min(2, 'City is required').max(60),
  neighborhood: z.string().trim().max(60).optional().or(z.literal('')),
  address: z.string().trim().min(5, 'Street address is required').max(180),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  email: z.string().trim().email('Valid email required').optional().or(z.literal('')),
  price_tier: z.number().int().min(1).max(4),
  description: z.string().trim().max(1000).optional().or(z.literal('')),
  special_offer_label: z.string().trim().max(120).optional().or(z.literal('')),
});

export const tableFormSchema = z.object({
  table_number: z.string().trim().min(1, 'Table number is required').max(20),
  label: z.string().trim().max(60).optional().or(z.literal('')),
  section: z.string().trim().min(1, 'Section is required').max(60),
  capacity: z.number().int().min(1).max(30),
  min_party_size: z.number().int().min(1).max(30),
  status: z.enum(['available', 'occupied', 'reserved', 'inactive']),
});

export const menuCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(60),
  description: z.string().trim().max(240).optional().or(z.literal('')),
  sort_order: z.number().int().min(0).max(999),
});

export const menuItemSchema = z.object({
  category_id: z.string().uuid('Choose a category'),
  name: z.string().trim().min(2, 'Dish name is required').max(100),
  description: z.string().trim().max(400).optional().or(z.literal('')),
  price_dollars: z.number().min(0, 'Price must be 0 or greater').max(10000),
  dietary: z.enum(['veg', 'non_veg', 'vegan']),
  is_available: z.boolean(),
});

export const createStaffSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required').max(80),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Temporary password must be at least 8 characters'),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  staff_role: z.enum(['manager', 'host', 'waiter', 'kitchen']),
});

export type SearchFormValues = z.infer<typeof searchSchema>;
export type LocationFormValues = z.infer<typeof locationSchema>;
export type LoginFormValues = z.infer<typeof loginSchema>;
export type SignupFormValues = z.infer<typeof signupSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
export type ReservationFormValues = z.infer<typeof reservationSchema>;
export type ReviewFormValues = z.infer<typeof reviewSchema>;
export type QrOrderSubmitValues = z.infer<typeof qrOrderSubmitSchema>;
export type RestaurantFormValues = z.infer<typeof restaurantFormSchema>;
export type TableFormValues = z.infer<typeof tableFormSchema>;
export type MenuCategoryValues = z.infer<typeof menuCategorySchema>;
export type MenuItemValues = z.infer<typeof menuItemSchema>;
export type CreateStaffValues = z.infer<typeof createStaffSchema>;
