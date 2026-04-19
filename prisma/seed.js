/**
 * @fileoverview StatBook Database Seed Script
 *
 * Creates comprehensive dummy data for all 6 roles:
 * - 1 Super Admin
 * - 5 Hospitals with Hospital Admins
 * - 15 Doctors (3 per hospital)
 * - 10 Users/Patients
 * - 5 Labs with Lab Admins
 * - 20 Lab Tests
 * - 30 Consultations
 * - 10 Lab Orders
 * - Revenue + LabRevenue records
 * - Unavailable dates
 * - OTP records
 *
 * Run: node prisma/seed.js
 *
 * @module prisma/seed
 */

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Hash a password with bcrypt (12 rounds).
 * @param {string} password
 * @returns {Promise<string>}
 */
async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

/**
 * Generates a unique ID with prefix.
 * @param {string} prefix
 * @returns {string}
 */
function generateId(prefix) {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
}

/**
 * Returns a random element from an array.
 * @param {Array} arr
 * @returns {*}
 */
function randomFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Returns a future date by adding days.
 * @param {number} daysFromNow
 * @returns {Date}
 */
function futureDate(daysFromNow) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d;
}

/**
 * Returns a past date by subtracting days.
 * @param {number} daysAgo
 * @returns {Date}
 */
function pastDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d;
}

// ── Seed Data Constants ───────────────────────────────────────────────────────

const INDIAN_STATES = [
  "Tamil Nadu",
  "Maharashtra",
  "Karnataka",
  "Delhi",
  "West Bengal",
];

const HOSPITAL_TYPES = [
  "Multispecialty",
  "Super Specialty",
  "Private",
  "Government",
  "Trust",
];

const SPECIALIZATIONS = [
  "General Medicine",
  "Cardiology",
  "Neurology",
  "Orthopedics",
  "Pediatrics",
  "Gynecology",
  "Dermatology",
  "Ophthalmology",
  "ENT",
  "Psychiatry",
  "Oncology",
  "Urology",
  "Gastroenterology",
  "Pulmonology",
  "Endocrinology",
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const TIME_SLOTS = [
  "9:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "2:00 PM",
  "3:00 PM",
  "4:00 PM",
  "5:00 PM",
];

const CONSULTATION_STATUSES = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
  "rescheduled",
];

const PAYMENT_STATUSES = ["paid", "pending", "failed"];

const TEST_CATEGORIES = [
  "Blood Test",
  "Urine Test",
  "Imaging",
  "Pathology",
  "Biochemistry",
  "Thyroid",
  "Diabetes",
  "Liver",
  "Kidney",
  "Cardiac",
];

// ── Hospital Data ─────────────────────────────────────────────────────────────

const hospitalsData = [
  {
    name: "Apollo Hospitals Chennai",
    city: "Chennai",
    district: "Chennai",
    state: "Tamil Nadu",
    address: "21 Greams Lane, Thousand Lights, Chennai",
    phone: "9876543210",
    email: "apollo.chennai@statbook.dev",
    type: "Super Specialty",
    website: "https://apollohospitals.com",
    onlineConsult: true,
    description:
      "Apollo Hospitals Chennai is one of India's premier multispecialty hospitals with world-class facilities and top doctors.",
    facilities: ["ICU", "Emergency", "Pharmacy", "Parking", "Ambulance", "Laboratory", "Radiology", "Blood Bank"],
    timings: { opening: "08:00", closing: "20:00" },
    locationLink: "https://maps.google.com/?q=Apollo+Hospitals+Chennai",
  },
  {
    name: "Fortis Hospital Mumbai",
    city: "Mumbai",
    district: "Mumbai",
    state: "Maharashtra",
    address: "Mulund Goregaon Link Road, Mumbai",
    phone: "9876543211",
    email: "fortis.mumbai@statbook.dev",
    type: "Multispecialty",
    website: "https://fortishealthcare.com",
    onlineConsult: true,
    description:
      "Fortis Hospital Mumbai provides comprehensive healthcare services with state-of-the-art medical technology.",
    facilities: ["ICU", "NICU", "Emergency", "Pharmacy", "Parking", "Cafeteria", "ATM", "Wifi"],
    timings: { opening: "07:00", closing: "21:00" },
    locationLink: "https://maps.google.com/?q=Fortis+Hospital+Mumbai",
  },
  {
    name: "Manipal Hospital Bangalore",
    city: "Bangalore",
    district: "Bengaluru Urban",
    state: "Karnataka",
    address: "98 HAL Airport Road, Bangalore",
    phone: "9876543212",
    email: "manipal.bangalore@statbook.dev",
    type: "Super Specialty",
    website: "https://manipalhospitals.com",
    onlineConsult: false,
    description:
      "Manipal Hospital Bangalore offers advanced medical care with cutting-edge technology and experienced specialists.",
    facilities: ["ICU", "OT", "Emergency", "Blood Bank", "Pharmacy", "Laboratory", "Radiology", "Lift"],
    timings: { opening: "06:00", closing: "22:00" },
    locationLink: "https://maps.google.com/?q=Manipal+Hospital+Bangalore",
  },
  {
    name: "AIIMS New Delhi",
    city: "New Delhi",
    district: "South Delhi",
    state: "Delhi",
    address: "Sri Aurobindo Marg, Ansari Nagar, New Delhi",
    phone: "9876543213",
    email: "aiims.delhi@statbook.dev",
    type: "Government",
    website: "https://aiims.edu",
    onlineConsult: true,
    description:
      "All India Institute of Medical Sciences is India's premier government medical institution providing quality healthcare to all.",
    facilities: ["ICU", "NICU", "Emergency", "Blood Bank", "Pharmacy", "Laboratory", "Radiology", "OT", "Ambulance"],
    timings: { opening: "08:00", closing: "18:00" },
    locationLink: "https://maps.google.com/?q=AIIMS+New+Delhi",
  },
  {
    name: "AMRI Hospital Kolkata",
    city: "Kolkata",
    district: "Kolkata",
    state: "West Bengal",
    address: "P-4 & 5, CIT Scheme LXXII, Gariahat Road",
    phone: "9876543214",
    email: "amri.kolkata@statbook.dev",
    type: "Private",
    website: "https://amrihospitals.in",
    onlineConsult: false,
    description:
      "AMRI Hospital Kolkata is a leading private hospital providing comprehensive healthcare with compassionate care.",
    facilities: ["ICU", "Emergency", "Pharmacy", "Parking", "Cafeteria", "Ambulance", "Laboratory"],
    timings: { opening: "07:00", closing: "20:00" },
    locationLink: "https://maps.google.com/?q=AMRI+Hospital+Kolkata",
  },
];

// ── Doctor Data per Hospital ──────────────────────────────────────────────────

const doctorsData = [
  // Apollo Chennai doctors
  {
    name: "Dr. Arjun Sharma",
    specializations: ["Cardiology", "General Medicine"],
    experience: 15,
    phone: "9801234567",
    email: "arjun.sharma@statbook.dev",
    address: "42 Anna Nagar, Chennai",
    dutyType: "interval",
    dutyStart: "09:00",
    dutyEnd: "17:00",
    bloodGroup: "O+",
    qualification: "MBBS, MD - Cardiology, DM - Interventional Cardiology",
    consultationFee: 800,
    hospitalIndex: 0,
  },
  {
    name: "Dr. Priya Venkatesh",
    specializations: ["Neurology", "Psychiatry"],
    experience: 12,
    phone: "9801234568",
    email: "priya.venkatesh@statbook.dev",
    address: "15 T Nagar, Chennai",
    dutyType: "full_day",
    bloodGroup: "A+",
    qualification: "MBBS, MD - Neurology, DM - Neurology",
    consultationFee: 700,
    hospitalIndex: 0,
  },
  {
    name: "Dr. Karthik Balaji",
    specializations: ["Orthopedics"],
    experience: 10,
    phone: "9801234569",
    email: "karthik.balaji@statbook.dev",
    address: "88 Adyar, Chennai",
    dutyType: "interval",
    dutyStart: "10:00",
    dutyEnd: "18:00",
    bloodGroup: "B+",
    qualification: "MBBS, MS - Orthopedics, Fellowship in Joint Replacement",
    consultationFee: 600,
    hospitalIndex: 0,
  },
  // Fortis Mumbai doctors
  {
    name: "Dr. Rahul Mehta",
    specializations: ["Gastroenterology", "General Medicine"],
    experience: 18,
    phone: "9802234567",
    email: "rahul.mehta@statbook.dev",
    address: "101 Bandra West, Mumbai",
    dutyType: "interval",
    dutyStart: "08:00",
    dutyEnd: "16:00",
    bloodGroup: "AB+",
    qualification: "MBBS, MD - Gastroenterology, DM - Gastroenterology",
    consultationFee: 1000,
    hospitalIndex: 1,
  },
  {
    name: "Dr. Sneha Kulkarni",
    specializations: ["Gynecology", "Obstetrics"],
    experience: 14,
    phone: "9802234568",
    email: "sneha.kulkarni@statbook.dev",
    address: "55 Andheri East, Mumbai",
    dutyType: "full_day",
    bloodGroup: "O-",
    qualification: "MBBS, MS - Obstetrics and Gynecology, Fellowship in Laparoscopy",
    consultationFee: 900,
    hospitalIndex: 1,
  },
  {
    name: "Dr. Vikram Joshi",
    specializations: ["Oncology", "Internal Medicine"],
    experience: 20,
    phone: "9802234569",
    email: "vikram.joshi@statbook.dev",
    address: "22 Juhu, Mumbai",
    dutyType: "interval",
    dutyStart: "11:00",
    dutyEnd: "19:00",
    bloodGroup: "A-",
    qualification: "MBBS, MD - Oncology, DM - Medical Oncology",
    consultationFee: 1200,
    hospitalIndex: 1,
  },
  // Manipal Bangalore doctors
  {
    name: "Dr. Ananya Krishnan",
    specializations: ["Pediatrics", "Neonatology"],
    experience: 11,
    phone: "9803234567",
    email: "ananya.krishnan@statbook.dev",
    address: "300 Indiranagar, Bangalore",
    dutyType: "interval",
    dutyStart: "09:00",
    dutyEnd: "17:00",
    bloodGroup: "B-",
    qualification: "MBBS, MD - Pediatrics, Fellowship in Neonatology",
    consultationFee: 650,
    hospitalIndex: 2,
  },
  {
    name: "Dr. Suresh Nair",
    specializations: ["Urology", "Nephrology"],
    experience: 16,
    phone: "9803234568",
    email: "suresh.nair@statbook.dev",
    address: "15 Koramangala, Bangalore",
    dutyType: "full_day",
    bloodGroup: "AB-",
    qualification: "MBBS, MS - Urology, MCh - Urology",
    consultationFee: 850,
    hospitalIndex: 2,
  },
  {
    name: "Dr. Deepa Reddy",
    specializations: ["Dermatology", "Cosmetology"],
    experience: 9,
    phone: "9803234569",
    email: "deepa.reddy@statbook.dev",
    address: "44 HSR Layout, Bangalore",
    dutyType: "interval",
    dutyStart: "10:00",
    dutyEnd: "18:00",
    bloodGroup: "O+",
    qualification: "MBBS, MD - Dermatology, Fellowship in Cosmetology",
    consultationFee: 700,
    hospitalIndex: 2,
  },
  // AIIMS Delhi doctors
  {
    name: "Dr. Rajiv Gupta",
    specializations: ["Pulmonology", "General Medicine"],
    experience: 22,
    phone: "9804234567",
    email: "rajiv.gupta@statbook.dev",
    address: "88 Safdarjung Enclave, Delhi",
    dutyType: "interval",
    dutyStart: "08:00",
    dutyEnd: "14:00",
    bloodGroup: "A+",
    qualification: "MBBS, MD - Pulmonology, DM - Pulmonary Medicine",
    consultationFee: 500,
    hospitalIndex: 3,
  },
  {
    name: "Dr. Meera Saxena",
    specializations: ["Endocrinology", "Diabetes"],
    experience: 13,
    phone: "9804234568",
    email: "meera.saxena@statbook.dev",
    address: "12 Greater Kailash, Delhi",
    dutyType: "full_day",
    bloodGroup: "B+",
    qualification: "MBBS, MD - Endocrinology, DM - Endocrinology",
    consultationFee: 550,
    hospitalIndex: 3,
  },
  {
    name: "Dr. Arun Kumar",
    specializations: ["Ophthalmology", "Retina"],
    experience: 17,
    phone: "9804234569",
    email: "arun.kumar@statbook.dev",
    address: "7 Vasant Vihar, Delhi",
    dutyType: "interval",
    dutyStart: "09:00",
    dutyEnd: "15:00",
    bloodGroup: "O-",
    qualification: "MBBS, MS - Ophthalmology, Fellowship in Retina",
    consultationFee: 600,
    hospitalIndex: 3,
  },
  // AMRI Kolkata doctors
  {
    name: "Dr. Subhash Ghosh",
    specializations: ["ENT", "Head and Neck Surgery"],
    experience: 19,
    phone: "9805234567",
    email: "subhash.ghosh@statbook.dev",
    address: "45 Lake Town, Kolkata",
    dutyType: "interval",
    dutyStart: "10:00",
    dutyEnd: "18:00",
    bloodGroup: "AB+",
    qualification: "MBBS, MS - ENT, DNB - Otolaryngology",
    consultationFee: 700,
    hospitalIndex: 4,
  },
  {
    name: "Dr. Rupa Banerjee",
    specializations: ["Psychiatry", "Neurology"],
    experience: 14,
    phone: "9805234568",
    email: "rupa.banerjee@statbook.dev",
    address: "78 Salt Lake City, Kolkata",
    dutyType: "full_day",
    bloodGroup: "A-",
    qualification: "MBBS, MD - Psychiatry, Fellowship in Addiction Medicine",
    consultationFee: 750,
    hospitalIndex: 4,
  },
  {
    name: "Dr. Amit Chatterjee",
    specializations: ["Cardiology", "Interventional Cardiology"],
    experience: 21,
    phone: "9805234569",
    email: "amit.chatterjee@statbook.dev",
    address: "22 Ballygunge, Kolkata",
    dutyType: "interval",
    dutyStart: "08:00",
    dutyEnd: "16:00",
    bloodGroup: "B+",
    qualification: "MBBS, MD - Cardiology, DM - Interventional Cardiology, FACC",
    consultationFee: 950,
    hospitalIndex: 4,
  },
];

// ── Lab Data ──────────────────────────────────────────────────────────────────

const labsData = [
  {
    name: "SRL Diagnostics Chennai",
    city: "Chennai",
    district: "Chennai",
    state: "Tamil Nadu",
    address: "No. 34, Dr Nair Road, T Nagar, Chennai",
    phone: "9870001001",
    email: "srl.chennai@statbook.dev",
    latitude: 13.0827,
    longitude: 80.2707,
  },
  {
    name: "Thyrocare Mumbai",
    city: "Mumbai",
    district: "Mumbai",
    state: "Maharashtra",
    address: "D-37/1, TTC Industrial Area, MIDC, Navi Mumbai",
    phone: "9870001002",
    email: "thyrocare.mumbai@statbook.dev",
    latitude: 19.076,
    longitude: 72.8777,
  },
  {
    name: "Metropolis Healthcare Bangalore",
    city: "Bangalore",
    district: "Bengaluru Urban",
    state: "Karnataka",
    address: "150 Infantry Road, Bangalore",
    phone: "9870001003",
    email: "metropolis.bangalore@statbook.dev",
    latitude: 12.9716,
    longitude: 77.5946,
  },
  {
    name: "Dr. Lal PathLabs Delhi",
    city: "New Delhi",
    district: "South Delhi",
    state: "Delhi",
    address: "Block E, Sector 18, Rohini, New Delhi",
    phone: "9870001004",
    email: "lalpathlab.delhi@statbook.dev",
    latitude: 28.7041,
    longitude: 77.1025,
  },
  {
    name: "Peerless Hospital Labs Kolkata",
    city: "Kolkata",
    district: "Kolkata",
    state: "West Bengal",
    address: "360, Panchasayar, Kolkata",
    phone: "9870001005",
    email: "peerless.kolkata@statbook.dev",
    latitude: 22.5726,
    longitude: 88.3639,
  },
];

// ── Lab Tests Data ────────────────────────────────────────────────────────────

const labTestsTemplate = [
  {
    name: "Complete Blood Count (CBC)",
    category: "Blood Test",
    description: "Measures different components of blood including RBC, WBC, platelets",
    price: 350,
    homeVisit: true,
    turnaroundHours: 12,
  },
  {
    name: "Blood Sugar (Fasting & PP)",
    category: "Diabetes",
    description: "Measures blood glucose levels to check for diabetes",
    price: 200,
    homeVisit: true,
    turnaroundHours: 6,
  },
  {
    name: "Lipid Profile",
    category: "Cardiac",
    description: "Measures cholesterol and triglycerides in blood",
    price: 450,
    homeVisit: true,
    turnaroundHours: 12,
  },
  {
    name: "Thyroid Function Test (TSH, T3, T4)",
    category: "Thyroid",
    description: "Evaluates thyroid gland function",
    price: 600,
    homeVisit: true,
    turnaroundHours: 24,
  },
  {
    name: "Liver Function Test (LFT)",
    category: "Liver",
    description: "Assesses liver health and function",
    price: 500,
    homeVisit: true,
    turnaroundHours: 12,
  },
  {
    name: "Kidney Function Test (KFT)",
    category: "Kidney",
    description: "Evaluates kidney health including creatinine and urea",
    price: 450,
    homeVisit: true,
    turnaroundHours: 12,
  },
  {
    name: "Urine Routine & Microscopy",
    category: "Urine Test",
    description: "Basic urine analysis for infections and kidney health",
    price: 150,
    homeVisit: false,
    turnaroundHours: 4,
  },
  {
    name: "HbA1c (Glycated Hemoglobin)",
    category: "Diabetes",
    description: "Measures average blood sugar over 3 months",
    price: 400,
    homeVisit: true,
    turnaroundHours: 24,
  },
  {
    name: "X-Ray Chest (PA View)",
    category: "Imaging",
    description: "X-ray of the chest to assess lungs and heart",
    price: 300,
    homeVisit: false,
    turnaroundHours: 2,
  },
  {
    name: "ECG (12 Lead)",
    category: "Cardiac",
    description: "Records electrical activity of the heart",
    price: 250,
    homeVisit: true,
    turnaroundHours: 2,
  },
  {
    name: "Vitamin D (25-OH)",
    category: "Blood Test",
    description: "Measures Vitamin D levels in blood",
    price: 700,
    homeVisit: true,
    turnaroundHours: 24,
  },
  {
    name: "Vitamin B12",
    category: "Blood Test",
    description: "Measures Vitamin B12 levels",
    price: 500,
    homeVisit: true,
    turnaroundHours: 24,
  },
  {
    name: "PSA (Prostate Specific Antigen)",
    category: "Pathology",
    description: "Screens for prostate conditions",
    price: 650,
    homeVisit: true,
    turnaroundHours: 24,
  },
  {
    name: "Dengue NS1 Antigen",
    category: "Pathology",
    description: "Detects Dengue fever infection",
    price: 800,
    homeVisit: true,
    turnaroundHours: 6,
  },
  {
    name: "COVID-19 RT-PCR",
    category: "Pathology",
    description: "Detects COVID-19 infection using RT-PCR method",
    price: 500,
    homeVisit: true,
    turnaroundHours: 24,
  },
  {
    name: "Iron Studies (Serum Iron, TIBC, Ferritin)",
    category: "Blood Test",
    description: "Evaluates iron metabolism in the body",
    price: 600,
    homeVisit: true,
    turnaroundHours: 24,
  },
  {
    name: "Ultrasound Abdomen",
    category: "Imaging",
    description: "Ultrasound scan of abdominal organs",
    price: 800,
    homeVisit: false,
    turnaroundHours: 2,
  },
  {
    name: "Blood Culture & Sensitivity",
    category: "Microbiology",
    description: "Detects bacterial infection in bloodstream",
    price: 900,
    homeVisit: true,
    turnaroundHours: 72,
  },
  {
    name: "ANA (Antinuclear Antibody)",
    category: "Pathology",
    description: "Screens for autoimmune diseases",
    price: 1000,
    homeVisit: true,
    turnaroundHours: 48,
  },
  {
    name: "Uric Acid",
    category: "Biochemistry",
    description: "Measures uric acid levels to diagnose gout",
    price: 200,
    homeVisit: true,
    turnaroundHours: 6,
  },
];

// ── User Data ─────────────────────────────────────────────────────────────────

const usersData = [
  {
    name: "Raj Kumar",
    email: "raj.kumar@statbook.dev",
    phone: "9900001001",
    familyMembers: [
      { name: "Sunita Kumar", relation: "Spouse", age: 35, bloodGroup: "A+" },
      { name: "Aryan Kumar", relation: "Child", age: 8, bloodGroup: "O+" },
    ],
  },
  {
    name: "Priya Sharma",
    email: "priya.sharma@statbook.dev",
    phone: "9900001002",
    familyMembers: [
      { name: "Ramesh Sharma", relation: "Parent", age: 62, bloodGroup: "B+" },
    ],
  },
  {
    name: "Aditya Verma",
    email: "aditya.verma@statbook.dev",
    phone: "9900001003",
    familyMembers: [],
  },
  {
    name: "Meena Iyer",
    email: "meena.iyer@statbook.dev",
    phone: "9900001004",
    familyMembers: [
      { name: "Suresh Iyer", relation: "Spouse", age: 42, bloodGroup: "O-" },
    ],
  },
  {
    name: "Rohit Singh",
    email: "rohit.singh@statbook.dev",
    phone: "9900001005",
    familyMembers: [
      { name: "Geeta Singh", relation: "Parent", age: 58, bloodGroup: "AB+" },
      { name: "Pooja Singh", relation: "Sibling", age: 28, bloodGroup: "A-" },
    ],
  },
  {
    name: "Anitha Nair",
    email: "anitha.nair@statbook.dev",
    phone: "9900001006",
    familyMembers: [],
  },
  {
    name: "Sanjay Gupta",
    email: "sanjay.gupta@statbook.dev",
    phone: "9900001007",
    familyMembers: [
      { name: "Kamla Gupta", relation: "Spouse", age: 40, bloodGroup: "B-" },
    ],
  },
  {
    name: "Lakshmi Devi",
    email: "lakshmi.devi@statbook.dev",
    phone: "9900001008",
    familyMembers: [
      { name: "Ramu Devi", relation: "Child", age: 12, bloodGroup: "O+" },
      { name: "Sita Devi", relation: "Child", age: 9, bloodGroup: "A+" },
    ],
  },
  {
    name: "Manoj Tiwari",
    email: "manoj.tiwari@statbook.dev",
    phone: "9900001009",
    familyMembers: [],
  },
  {
    name: "Divya Pillai",
    email: "divya.pillai@statbook.dev",
    phone: "9900001010",
    familyMembers: [
      { name: "Rajan Pillai", relation: "Spouse", age: 33, bloodGroup: "AB-" },
    ],
  },
];

// ── Main Seed Function ────────────────────────────────────────────────────────

async function main() {
  console.log("\n╔════════════════════════════════════════╗");
  console.log("║   StatBook Database Seed Starting...   ║");
  console.log("╚════════════════════════════════════════╝\n");

  // ── STEP 1: Clean existing data ─────────────────────────────────────────────
  console.log("🗑️  Clearing existing data...");

  await prisma.oTP.deleteMany();
  await prisma.unavailableDate.deleteMany();
  await prisma.labOrder.deleteMany();
  await prisma.labRevenue.deleteMany();
  await prisma.labTest.deleteMany();
  await prisma.lab.deleteMany();
  await prisma.consultation.deleteMany();
  await prisma.revenue.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.hospital.deleteMany();
  await prisma.user.deleteMany();
  await prisma.superAdmin.deleteMany();

  console.log("✅ Existing data cleared.\n");

  // ── STEP 2: Create Super Admin ──────────────────────────────────────────────
  console.log("👤 Creating Super Admin...");

  const superAdmin = await prisma.superAdmin.create({
    data: {
      name: "StatBook Super Admin",
      email: "superadmin@statbook.dev",
      password: await hashPassword("SuperAdmin@123"),
      phone: "9999999999",
    },
  });

  console.log(`   ✅ Super Admin: ${superAdmin.email}`);
  console.log(`      Password: SuperAdmin@123\n`);

  // ── STEP 3: Create Hospitals ────────────────────────────────────────────────
  console.log("🏥 Creating Hospitals...");

  const createdHospitals = [];

  for (let i = 0; i < hospitalsData.length; i++) {
    const hData = hospitalsData[i];
    const hospitalId = generateId("HSP");
    const password = await hashPassword("Hospital@123");

    const hospital = await prisma.hospital.create({
      data: {
        hospitalId,
        name: hData.name,
        locationLink: hData.locationLink,
        address: hData.address,
        city: hData.city,
        district: hData.district,
        state: hData.state,
        email: hData.email,
        phone: hData.phone,
        timings: hData.timings,
        type: hData.type,
        password,
        website: hData.website,
        logo: null,
        status: "active",
        description: hData.description,
        facilities: hData.facilities,
        onlineConsult: hData.onlineConsult,
        bankDetails: {
          accountHolder: hData.name,
          accountNumber: `${Math.floor(10000000000 + Math.random() * 90000000000)}`,
          ifsc: `HDFC${Math.floor(1000000 + Math.random() * 9000000)}`,
          bankName: "HDFC Bank",
          branch: hData.city,
        },
        lastActiveAt: new Date(),
      },
    });

    createdHospitals.push(hospital);
    console.log(`   ✅ Hospital ${i + 1}: ${hospital.name}`);
    console.log(`      Email: ${hospital.email} | Password: Hospital@123`);
  }

  console.log();

  // ── STEP 4: Create Doctors ──────────────────────────────────────────────────
  console.log("👨‍⚕️ Creating Doctors...");

  const createdDoctors = [];

  for (let i = 0; i < doctorsData.length; i++) {
    const dData = doctorsData[i];
    const doctorId = generateId("DOC");
    const password = await hashPassword("Doctor@123");
    const hospital = createdHospitals[dData.hospitalIndex];

    const doctor = await prisma.doctor.create({
      data: {
        doctorId,
        name: dData.name,
        specializations: dData.specializations,
        experience: dData.experience,
        phone: dData.phone,
        email: dData.email,
        address: dData.address,
        password,
        dutyType: dData.dutyType,
        dutyStart: dData.dutyStart ?? null,
        dutyEnd: dData.dutyEnd ?? null,
        bloodGroup: dData.bloodGroup,
        qualification: dData.qualification,
        consultationFee: dData.consultationFee,
        photo: null,
        status: "active",
        hospitalId: hospital.id,
      },
    });

    createdDoctors.push(doctor);
    console.log(`   ✅ Doctor ${i + 1}: ${doctor.name} @ ${hospital.name}`);
    console.log(`      Email: ${doctor.email} | Password: Doctor@123`);
  }

  console.log();

  // ── STEP 5: Create Users ────────────────────────────────────────────────────
  console.log("👥 Creating Users/Patients...");

  const createdUsers = [];

  for (let i = 0; i < usersData.length; i++) {
    const uData = usersData[i];
    const userId = generateId("USR");
    const password = await hashPassword("User@123");

    const user = await prisma.user.create({
      data: {
        userId,
        name: uData.name,
        email: uData.email,
        phone: uData.phone,
        password,
        status: "active",
        avatar: null,
        familyMembers: uData.familyMembers,
      },
    });

    createdUsers.push(user);
    console.log(`   ✅ User ${i + 1}: ${user.name}`);
    console.log(`      Email: ${user.email} | Password: User@123`);
  }

  console.log();

  // ── STEP 6: Create Labs ─────────────────────────────────────────────────────
  console.log("🧪 Creating Labs...");

  const createdLabs = [];

  for (let i = 0; i < labsData.length; i++) {
    const lData = labsData[i];
    const labId = generateId("LAB");
    const password = await hashPassword("Lab@123");

    const lab = await prisma.lab.create({
      data: {
        labId,
        name: lData.name,
        address: lData.address,
        city: lData.city,
        district: lData.district,
        state: lData.state,
        email: lData.email,
        phone: lData.phone,
        password,
        logo: null,
        status: "active",
        latitude: lData.latitude,
        longitude: lData.longitude,
        bankDetails: {
          accountHolder: lData.name,
          accountNumber: `${Math.floor(10000000000 + Math.random() * 90000000000)}`,
          ifsc: `ICIC${Math.floor(1000000 + Math.random() * 9000000)}`,
          bankName: "ICICI Bank",
          branch: lData.city,
        },
        lastActiveAt: new Date(),
      },
    });

    createdLabs.push(lab);
    console.log(`   ✅ Lab ${i + 1}: ${lab.name}`);
    console.log(`      Email: ${lab.email} | Password: Lab@123`);
  }

  console.log();

  // ── STEP 7: Create Lab Tests ────────────────────────────────────────────────
  console.log("🔬 Creating Lab Tests...");

  const createdLabTests = [];

  for (let labIdx = 0; labIdx < createdLabs.length; labIdx++) {
    const lab = createdLabs[labIdx];

    // Each lab gets 4 tests
    const testsForThisLab = labTestsTemplate.slice(
      labIdx * 4,
      labIdx * 4 + 4
    );

    for (const testTemplate of testsForThisLab) {
      const testId = generateId("TST");

      const test = await prisma.labTest.create({
        data: {
          testId,
          labId: lab.id,
          name: testTemplate.name,
          category: testTemplate.category,
          description: testTemplate.description,
          price: testTemplate.price,
          homeVisit: testTemplate.homeVisit,
          turnaroundHours: testTemplate.turnaroundHours,
          status: "active",
        },
      });

      createdLabTests.push({ test, lab });
    }
  }

  console.log(`   ✅ Created ${createdLabTests.length} lab tests across ${createdLabs.length} labs`);
  console.log();

  // ── STEP 8: Create Consultations ────────────────────────────────────────────
  console.log("📅 Creating Consultations...");

  const createdConsultations = [];
  const platformFeeRate = 0.025; // 2.5%

  const consultationScenarios = [
    // Completed past consultations
    { daysOffset: -10, status: "completed", paymentStatus: "paid" },
    { daysOffset: -8, status: "completed", paymentStatus: "paid" },
    { daysOffset: -6, status: "completed", paymentStatus: "paid" },
    { daysOffset: -5, status: "completed", paymentStatus: "paid" },
    { daysOffset: -4, status: "cancelled", paymentStatus: "paid" },
    { daysOffset: -3, status: "completed", paymentStatus: "paid" },
    { daysOffset: -3, status: "rescheduled", paymentStatus: "paid" },
    { daysOffset: -2, status: "completed", paymentStatus: "paid" },
    { daysOffset: -2, status: "completed", paymentStatus: "paid" },
    { daysOffset: -1, status: "completed", paymentStatus: "paid" },
    // Today's consultations
    { daysOffset: 0, status: "confirmed", paymentStatus: "paid" },
    { daysOffset: 0, status: "confirmed", paymentStatus: "paid" },
    { daysOffset: 0, status: "pending", paymentStatus: "paid" },
    // Future consultations
    { daysOffset: 1, status: "confirmed", paymentStatus: "paid" },
    { daysOffset: 2, status: "confirmed", paymentStatus: "paid" },
    { daysOffset: 3, status: "pending", paymentStatus: "paid" },
    { daysOffset: 5, status: "confirmed", paymentStatus: "paid" },
    { daysOffset: 7, status: "pending", paymentStatus: "pending" },
    { daysOffset: 8, status: "pending", paymentStatus: "pending" },
    { daysOffset: 10, status: "pending", paymentStatus: "pending" },
    // Online consultations
    { daysOffset: -2, status: "completed", paymentStatus: "paid", forceOnline: true },
    { daysOffset: 0, status: "confirmed", paymentStatus: "paid", forceOnline: true },
    { daysOffset: 1, status: "confirmed", paymentStatus: "paid", forceOnline: true },
    { daysOffset: 3, status: "pending", paymentStatus: "paid", forceOnline: true },
    // More variety
    { daysOffset: -7, status: "cancelled", paymentStatus: "paid" },
    { daysOffset: -5, status: "rescheduled", paymentStatus: "paid" },
    { daysOffset: -4, status: "completed", paymentStatus: "paid" },
    { daysOffset: -1, status: "completed", paymentStatus: "paid" },
    { daysOffset: 4, status: "confirmed", paymentStatus: "paid" },
    { daysOffset: 6, status: "pending", paymentStatus: "paid" },
  ];

  for (let i = 0; i < consultationScenarios.length; i++) {
    const scenario = consultationScenarios[i];
    const user = createdUsers[i % createdUsers.length];
    const doctor = createdDoctors[i % createdDoctors.length];
    const hospital = createdHospitals.find(
      (h) => h.id === doctor.hospitalId
    );

    const consultationId = generateId("CON");
    const appointmentDate = new Date();
    appointmentDate.setDate(
      appointmentDate.getDate() + scenario.daysOffset
    );
    appointmentDate.setHours(10 + (i % 8), 0, 0, 0);

    const isOnline =
      scenario.forceOnline ||
      (hospital.onlineConsult && Math.random() > 0.6);

    const meetLink =
      isOnline
        ? `https://meet.google.com/${Math.random()
            .toString(36)
            .substring(2, 12)}`
        : null;

    const consultationFee = doctor.consultationFee;
    const platformFee =
      Math.round(consultationFee * platformFeeRate * 100) / 100;
    const totalAmount = consultationFee + platformFee;

    const paymentId =
      scenario.paymentStatus === "paid"
        ? `pay_${Math.random().toString(36).substring(2, 18)}`
        : null;

    const statusHistory = [
      {
        from: null,
        to: "pending",
        changedBy: "user",
        changedById: user.id,
        changedAt: new Date(appointmentDate.getTime() - 86400000).toISOString(),
      },
    ];

    if (scenario.paymentStatus === "paid") {
      statusHistory.push({
        from: "pending",
        to: "confirmed",
        changedBy: "payment_gateway",
        changedAt: new Date(appointmentDate.getTime() - 80000000).toISOString(),
      });
    }

    if (scenario.status === "completed") {
      statusHistory.push({
        from: "confirmed",
        to: "completed",
        changedBy: "hospital_admin",
        changedById: hospital.id,
        changedAt: new Date(appointmentDate.getTime() + 3600000).toISOString(),
      });
    }

    if (scenario.status === "cancelled") {
      statusHistory.push({
        from: "confirmed",
        to: "cancelled",
        changedBy: "hospital_admin",
        changedById: hospital.id,
        changedAt: new Date(appointmentDate.getTime() - 7200000).toISOString(),
        reason: "Doctor unavailable due to emergency",
      });
    }

    if (scenario.status === "rescheduled") {
      statusHistory.push({
        from: "confirmed",
        to: "rescheduled",
        changedBy: "hospital_admin",
        changedById: hospital.id,
        changedAt: new Date(appointmentDate.getTime() - 7200000).toISOString(),
        reason: "Doctor on leave",
      });
    }

    const consultation = await prisma.consultation.create({
      data: {
        consultationId,
        userId: user.id,
        hospitalId: hospital.id,
        doctorId: doctor.id,
        patientName: user.name,
        type: isOnline ? "online" : "offline",
        date: appointmentDate,
        timeSlot: TIME_SLOTS[i % TIME_SLOTS.length],
        description:
          i % 3 === 0
            ? "Patient complains of chest pain and shortness of breath."
            : i % 3 === 1
            ? "Routine checkup and follow-up."
            : null,
        status: scenario.status,
        statusChangedBy:
          scenario.status !== "pending"
            ? scenario.status === "completed"
              ? "hospital_admin"
              : "system"
            : null,
        statusHistory,
        paymentId,
        paymentStatus: scenario.paymentStatus,
        meetLink,
        amount: consultationFee,
        platformFee,
        totalAmount,
      },
    });

    createdConsultations.push(consultation);
  }

  console.log(`   ✅ Created ${createdConsultations.length} consultations`);
  console.log(
    `      - ${createdConsultations.filter((c) => c.status === "completed").length} completed`
  );
  console.log(
    `      - ${createdConsultations.filter((c) => c.status === "confirmed").length} confirmed`
  );
  console.log(
    `      - ${createdConsultations.filter((c) => c.status === "pending").length} pending`
  );
  console.log(
    `      - ${createdConsultations.filter((c) => c.type === "online").length} online`
  );
  console.log();

  // ── STEP 9: Create Lab Orders ───────────────────────────────────────────────
  console.log("📦 Creating Lab Orders...");

  const labOrderScenarios = [
    { status: "completed", paymentStatus: "paid", visitType: "home", daysOffset: -5 },
    { status: "completed", paymentStatus: "paid", visitType: "lab", daysOffset: -3 },
    { status: "confirmed", paymentStatus: "paid", visitType: "home", daysOffset: 1 },
    { status: "confirmed", paymentStatus: "paid", visitType: "lab", daysOffset: 2 },
    { status: "pending", paymentStatus: "paid", visitType: "home", daysOffset: 3 },
    { status: "pending", paymentStatus: "pending", visitType: "lab", daysOffset: 5 },
    { status: "completed", paymentStatus: "paid", visitType: "home", daysOffset: -7 },
    { status: "cancelled", paymentStatus: "paid", visitType: "lab", daysOffset: -2 },
    { status: "confirmed", paymentStatus: "paid", visitType: "home", daysOffset: 4 },
    { status: "pending", paymentStatus: "pending", visitType: "lab", daysOffset: 7 },
  ];

  for (let i = 0; i < labOrderScenarios.length; i++) {
    const scenario = labOrderScenarios[i];
    const user = createdUsers[i % createdUsers.length];
    const { test, lab } = createdLabTests[i % createdLabTests.length];

    const orderId = generateId("ORD");
    const orderDate = new Date();
    orderDate.setDate(orderDate.getDate() + scenario.daysOffset);

    const testPrice = test.price;
    const platformFee =
      Math.round(testPrice * platformFeeRate * 100) / 100;
    const totalAmount = testPrice + platformFee;

    const paymentId =
      scenario.paymentStatus === "paid"
        ? `pay_${Math.random().toString(36).substring(2, 18)}`
        : null;

    await prisma.labOrder.create({
      data: {
        orderId,
        userId: user.id,
        labId: lab.id,
        testId: test.id,
        visitType: scenario.visitType,
        date: orderDate,
        status: scenario.status,
        paymentId,
        paymentStatus: scenario.paymentStatus,
        amount: testPrice,
        platformFee,
        totalAmount,
      },
    });
  }

  console.log(`   ✅ Created ${labOrderScenarios.length} lab orders`);
  console.log();

  // ── STEP 10: Create Revenue Records ────────────────────────────────────────
  console.log("💰 Creating Revenue Records...");

  // Calculate previous Sunday-Saturday period
  const now = new Date();
  const dayOfWeek = now.getDay();
  const prevSunday = new Date(now);
  prevSunday.setDate(now.getDate() - dayOfWeek - 7);
  prevSunday.setHours(0, 0, 0, 0);

  const prevSaturday = new Date(prevSunday);
  prevSaturday.setDate(prevSunday.getDate() + 6);
  prevSaturday.setHours(23, 59, 59, 999);

  // Current week
  const currSunday = new Date(now);
  currSunday.setDate(now.getDate() - dayOfWeek);
  currSunday.setHours(0, 0, 0, 0);

  const currSaturday = new Date(currSunday);
  currSaturday.setDate(currSunday.getDate() + 6);
  currSaturday.setHours(23, 59, 59, 999);

  let revenueCount = 0;

  for (const hospital of createdHospitals) {
    // Previous week revenue (settled)
    const prevWeekConsultations = createdConsultations.filter(
      (c) =>
        c.hospitalId === hospital.id &&
        c.paymentStatus === "paid" &&
        new Date(c.createdAt) >= prevSunday &&
        new Date(c.createdAt) <= prevSaturday
    );

    if (prevWeekConsultations.length > 0 || Math.random() > 0.3) {
      const amount =
        prevWeekConsultations.reduce((sum, c) => sum + c.amount, 0) ||
        Math.floor(15000 + Math.random() * 35000);

      await prisma.revenue.create({
        data: {
          hospitalId: hospital.id,
          weekStart: prevSunday,
          weekEnd: prevSaturday,
          amount,
          status: "settled",
          settledAt: new Date(),
          invoiceId: generateId("INV"),
          invoiceUrl: null,
        },
      });
      revenueCount++;
    }

    // Current week revenue (unsettled)
    const currWeekConsultations = createdConsultations.filter(
      (c) =>
        c.hospitalId === hospital.id &&
        c.paymentStatus === "paid" &&
        new Date(c.createdAt) >= currSunday &&
        new Date(c.createdAt) <= currSaturday
    );

    if (currWeekConsultations.length > 0 || Math.random() > 0.4) {
      const amount =
        currWeekConsultations.reduce((sum, c) => sum + c.amount, 0) ||
        Math.floor(8000 + Math.random() * 20000);

      await prisma.revenue.create({
        data: {
          hospitalId: hospital.id,
          weekStart: currSunday,
          weekEnd: currSaturday,
          amount,
          status: "unsettled",
          settledAt: null,
          invoiceId: null,
          invoiceUrl: null,
        },
      });
      revenueCount++;
    }
  }

  // Lab Revenue Records
  let labRevenueCount = 0;

  for (const lab of createdLabs) {
    // Previous week (settled)
    await prisma.labRevenue.create({
      data: {
        labId: lab.id,
        weekStart: prevSunday,
        weekEnd: prevSaturday,
        amount: Math.floor(5000 + Math.random() * 15000),
        status: "settled",
        settledAt: new Date(),
        invoiceId: generateId("INV"),
        invoiceUrl: null,
      },
    });
    labRevenueCount++;

    // Current week (unsettled)
    await prisma.labRevenue.create({
      data: {
        labId: lab.id,
        weekStart: currSunday,
        weekEnd: currSaturday,
        amount: Math.floor(2000 + Math.random() * 8000),
        status: "unsettled",
        settledAt: null,
        invoiceId: null,
        invoiceUrl: null,
      },
    });
    labRevenueCount++;
  }

  console.log(`   ✅ Created ${revenueCount} hospital revenue records`);
  console.log(`   ✅ Created ${labRevenueCount} lab revenue records`);
  console.log();

  // ── STEP 11: Create Unavailable Dates ──────────────────────────────────────
  console.log("📆 Creating Doctor Unavailable Dates...");

  // Mark first doctor as unavailable for a future period
  const unavailableDoctor = createdDoctors[0];
  const unavailStart = futureDate(14);
  const unavailEnd = futureDate(17);

  await prisma.unavailableDate.create({
    data: {
      doctorId: unavailableDoctor.id,
      startDate: unavailStart,
      endDate: unavailEnd,
      reason: "Medical Conference — Mumbai",
    },
  });

  // Mark another doctor unavailable
  const unavailableDoctor2 = createdDoctors[3];
  const unavailStart2 = futureDate(20);
  const unavailEnd2 = futureDate(22);

  await prisma.unavailableDate.create({
    data: {
      doctorId: unavailableDoctor2.id,
      startDate: unavailStart2,
      endDate: unavailEnd2,
      reason: "Annual Leave",
    },
  });

  console.log(`   ✅ Created 2 unavailable date records`);
  console.log();

  // ── STEP 12: Create OTP Records ─────────────────────────────────────────────
  console.log("🔑 Creating Sample OTP Records...");

  await prisma.oTP.create({
    data: {
      email: "test@statbook.dev",
      otp: "482916",
      purpose: "password_change",
      expiresAt: futureDate(1),
      used: false,
    },
  });

  await prisma.oTP.create({
    data: {
      email: "hospital@statbook.dev",
      otp: "293847",
      purpose: "profile_edit",
      expiresAt: pastDate(1),
      used: true,
    },
  });

  console.log(`   ✅ Created 2 OTP records`);
  console.log();

  // ── SUMMARY ─────────────────────────────────────────────────────────────────

  console.log("╔════════════════════════════════════════════════╗");
  console.log("║          StatBook Seed Complete! 🎉            ║");
  console.log("╠════════════════════════════════════════════════╣");
  console.log("║                                                ║");
  console.log("║  LOGIN CREDENTIALS:                            ║");
  console.log("║                                                ║");
  console.log("║  SUPER ADMIN                                   ║");
  console.log("║  Email: superadmin@statbook.dev                ║");
  console.log("║  Password: SuperAdmin@123                      ║");
  console.log("║  Redirect: /super-admin/dashboard              ║");
  console.log("║                                                ║");
  console.log("║  HOSPITAL ADMIN (any of 5)                     ║");
  console.log("║  Email: apollo.chennai@statbook.dev            ║");
  console.log("║  Email: fortis.mumbai@statbook.dev             ║");
  console.log("║  Email: manipal.bangalore@statbook.dev         ║");
  console.log("║  Email: aiims.delhi@statbook.dev               ║");
  console.log("║  Email: amri.kolkata@statbook.dev              ║");
  console.log("║  Password: Hospital@123                        ║");
  console.log("║  Redirect: /hospital-admin/dashboard           ║");
  console.log("║                                                ║");
  console.log("║  DOCTOR ADMIN (sample)                         ║");
  console.log("║  Email: arjun.sharma@statbook.dev              ║");
  console.log("║  Email: priya.venkatesh@statbook.dev           ║");
  console.log("║  Email: rahul.mehta@statbook.dev               ║");
  console.log("║  Password: Doctor@123                          ║");
  console.log("║  Redirect: /doctor-admin/dashboard             ║");
  console.log("║                                                ║");
  console.log("║  LAB ADMIN (any of 5)                          ║");
  console.log("║  Email: srl.chennai@statbook.dev               ║");
  console.log("║  Email: thyrocare.mumbai@statbook.dev          ║");
  console.log("║  Email: lalpathlab.delhi@statbook.dev          ║");
  console.log("║  Password: Lab@123                             ║");
  console.log("║  Redirect: /lab-admin/dashboard                ║");
  console.log("║                                                ║");
  console.log("║  USER/PATIENT (sample)                         ║");
  console.log("║  Email: raj.kumar@statbook.dev                 ║");
  console.log("║  Email: priya.sharma@statbook.dev              ║");
  console.log("║  Email: rohit.singh@statbook.dev               ║");
  console.log("║  Password: User@123                            ║");
  console.log("║  Redirect: /home                               ║");
  console.log("║                                                ║");
  console.log("║  DATABASE STATS:                               ║");
  console.log(`║  • 1 Super Admin                               ║`);
  console.log(`║  • ${createdHospitals.length} Hospitals                              ║`);
  console.log(`║  • ${createdDoctors.length} Doctors                               ║`);
  console.log(`║  • ${createdUsers.length} Users/Patients                        ║`);
  console.log(`║  • ${createdLabs.length} Labs                                    ║`);
  console.log(`║  • ${createdLabTests.length} Lab Tests                             ║`);
  console.log(`║  • ${createdConsultations.length} Consultations                        ║`);
  console.log(`║  • ${labOrderScenarios.length} Lab Orders                            ║`);
  console.log(`║  • ${revenueCount + labRevenueCount} Revenue Records                       ║`);
  console.log("║                                                ║");
  console.log("╚════════════════════════════════════════════════╝\n");
}

// ── Run seed ──────────────────────────────────────────────────────────────────

main()
  .catch((err) => {
    console.error("\n❌ Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });