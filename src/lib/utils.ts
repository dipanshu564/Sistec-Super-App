import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const DEPARTMENTS = [
  'Computer Science',
  'Cyber Security',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical Engineering',
  'Electronics Engineering'
];

export const ROLES = ['student', 'teacher', 'hod', 'admin'];

export const COLLEGE_NAME = "Sagar Institute of Science and Technology, Bhopal";
export const COLLEGE_FULL_NAME = "Sagar Institute of Science and Technology, Bhopal, Madhya Pradesh";
