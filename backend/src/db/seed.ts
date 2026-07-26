import { Pool } from "pg";
import dotenv from "dotenv";
import crypto from "crypto";

dotenv.config();

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

interface SeedUser {
  name: string;
  mobile: string;
  email: string;
  city: string;
  address: string | null;
  status: "registration" | "selected" | "waiting" | "present";
  qr_generated: boolean;
  email_sent: boolean;
  avatar: string;
}

const seedUsers: SeedUser[] = [
  // Pune (10)
  { name: "Aarav Kulkarni", mobile: "9823456701", email: "aarav.kulkarni@gmail.com", city: "Pune", address: "Kothrud, Pune 411038", status: "selected", qr_generated: true, email_sent: true, avatar: "A" },
  { name: "Sneha Deshmukh", mobile: "9823456702", email: "sneha.deshmukh@gmail.com", city: "Pune", address: "Baner, Pune 411045", status: "present", qr_generated: true, email_sent: true, avatar: "S" },
  { name: "Rohan Patil", mobile: "9823456703", email: "rohan.patil@gmail.com", city: "Pune", address: "Hinjewadi, Pune 411057", status: "registration", qr_generated: false, email_sent: false, avatar: "R" },
  { name: "Priya Joshi", mobile: "9823456704", email: "priya.joshi@gmail.com", city: "Pune", address: "Wakad, Pune 411057", status: "waiting", qr_generated: true, email_sent: true, avatar: "P" },
  { name: "Vikram Gaikwad", mobile: "9823456705", email: "vikram.gaikwad@gmail.com", city: "Pune", address: "Viman Nagar, Pune 411014", status: "selected", qr_generated: true, email_sent: true, avatar: "V" },
  { name: "Ananya Bhosale", mobile: "9823456706", email: "ananya.bhosale@gmail.com", city: "Pune", address: "Aundh, Pune 411007", status: "registration", qr_generated: false, email_sent: false, avatar: "A" },
  { name: "Siddharth More", mobile: "9823456707", email: "siddharth.more@gmail.com", city: "Pune", address: "Hadapsar, Pune 411028", status: "present", qr_generated: true, email_sent: true, avatar: "S" },
  { name: "Kavita Pawar", mobile: "9823456708", email: "kavita.pawar@gmail.com", city: "Pune", address: "Karve Nagar, Pune 411052", status: "waiting", qr_generated: true, email_sent: false, avatar: "K" },
  { name: "Nikhil Chavan", mobile: "9823456709", email: "nikhil.chavan@gmail.com", city: "Pune", address: "Pimpri, Pune 411018", status: "registration", qr_generated: false, email_sent: false, avatar: "N" },
  { name: "Meera Shinde", mobile: "9823456710", email: "meera.shinde@gmail.com", city: "Pune", address: null, status: "selected", qr_generated: true, email_sent: true, avatar: "M" },

  // Mumbai (10)
  { name: "Arjun Sharma", mobile: "9876543201", email: "arjun.sharma@gmail.com", city: "Mumbai", address: "Andheri West, Mumbai 400058", status: "present", qr_generated: true, email_sent: true, avatar: "A" },
  { name: "Pooja Mehta", mobile: "9876543202", email: "pooja.mehta@gmail.com", city: "Mumbai", address: "Bandra, Mumbai 400050", status: "selected", qr_generated: true, email_sent: true, avatar: "P" },
  { name: "Rahul Desai", mobile: "9876543203", email: "rahul.desai@gmail.com", city: "Mumbai", address: "Dadar, Mumbai 400014", status: "registration", qr_generated: false, email_sent: false, avatar: "R" },
  { name: "Nisha Patel", mobile: "9876543204", email: "nisha.patel@gmail.com", city: "Mumbai", address: "Borivali, Mumbai 400066", status: "waiting", qr_generated: true, email_sent: true, avatar: "N" },
  { name: "Amit Thakkar", mobile: "9876543205", email: "amit.thakkar@gmail.com", city: "Mumbai", address: "Powai, Mumbai 400076", status: "selected", qr_generated: true, email_sent: false, avatar: "A" },
  { name: "Deepika Sawant", mobile: "9876543206", email: "deepika.sawant@gmail.com", city: "Mumbai", address: "Malad, Mumbai 400064", status: "present", qr_generated: true, email_sent: true, avatar: "D" },
  { name: "Karan Naik", mobile: "9876543207", email: "karan.naik@gmail.com", city: "Mumbai", address: null, status: "registration", qr_generated: false, email_sent: false, avatar: "K" },
  { name: "Riya Kapoor", mobile: "9876543208", email: "riya.kapoor@gmail.com", city: "Mumbai", address: "Goregaon, Mumbai 400063", status: "waiting", qr_generated: true, email_sent: true, avatar: "R" },
  { name: "Yash Rane", mobile: "9876543209", email: "yash.rane@gmail.com", city: "Mumbai", address: "Thane West, Mumbai 400601", status: "selected", qr_generated: true, email_sent: true, avatar: "Y" },
  { name: "Shreya Jadhav", mobile: "9876543210", email: "shreya.jadhav@gmail.com", city: "Mumbai", address: "Kurla, Mumbai 400070", status: "registration", qr_generated: false, email_sent: false, avatar: "S" },

  // Bangalore (8)
  { name: "Aditya Reddy", mobile: "9945678901", email: "aditya.reddy@gmail.com", city: "Bangalore", address: "Koramangala, Bangalore 560034", status: "present", qr_generated: true, email_sent: true, avatar: "A" },
  { name: "Divya Hegde", mobile: "9945678902", email: "divya.hegde@gmail.com", city: "Bangalore", address: "Whitefield, Bangalore 560066", status: "selected", qr_generated: true, email_sent: true, avatar: "D" },
  { name: "Manish Kumar", mobile: "9945678903", email: "manish.kumar.blr@gmail.com", city: "Bangalore", address: "Indiranagar, Bangalore 560038", status: "registration", qr_generated: false, email_sent: false, avatar: "M" },
  { name: "Swathi Nair", mobile: "9945678904", email: "swathi.nair@gmail.com", city: "Bangalore", address: "HSR Layout, Bangalore 560102", status: "waiting", qr_generated: true, email_sent: false, avatar: "S" },
  { name: "Rajesh Gowda", mobile: "9945678905", email: "rajesh.gowda@gmail.com", city: "Bangalore", address: null, status: "selected", qr_generated: true, email_sent: true, avatar: "R" },
  { name: "Lakshmi Rao", mobile: "9945678906", email: "lakshmi.rao@gmail.com", city: "Bangalore", address: "Electronic City, Bangalore 560100", status: "present", qr_generated: true, email_sent: true, avatar: "L" },
  { name: "Suresh Bhat", mobile: "9945678907", email: "suresh.bhat@gmail.com", city: "Bangalore", address: "Marathahalli, Bangalore 560037", status: "registration", qr_generated: false, email_sent: false, avatar: "S" },
  { name: "Anjali Shetty", mobile: "9945678908", email: "anjali.shetty@gmail.com", city: "Bangalore", address: "JP Nagar, Bangalore 560078", status: "waiting", qr_generated: true, email_sent: true, avatar: "A" },

  // Hyderabad (8)
  { name: "Venkat Rao", mobile: "9701234501", email: "venkat.rao@gmail.com", city: "Hyderabad", address: "Madhapur, Hyderabad 500081", status: "selected", qr_generated: true, email_sent: true, avatar: "V" },
  { name: "Pallavi Reddy", mobile: "9701234502", email: "pallavi.reddy@gmail.com", city: "Hyderabad", address: "Gachibowli, Hyderabad 500032", status: "present", qr_generated: true, email_sent: true, avatar: "P" },
  { name: "Harish Varma", mobile: "9701234503", email: "harish.varma@gmail.com", city: "Hyderabad", address: "Kukatpally, Hyderabad 500072", status: "registration", qr_generated: false, email_sent: false, avatar: "H" },
  { name: "Sravani Devi", mobile: "9701234504", email: "sravani.devi@gmail.com", city: "Hyderabad", address: null, status: "waiting", qr_generated: true, email_sent: true, avatar: "S" },
  { name: "Pavan Kumar", mobile: "9701234505", email: "pavan.kumar.hyd@gmail.com", city: "Hyderabad", address: "Begumpet, Hyderabad 500016", status: "selected", qr_generated: true, email_sent: false, avatar: "P" },
  { name: "Keerthi Srinivas", mobile: "9701234506", email: "keerthi.srinivas@gmail.com", city: "Hyderabad", address: "Banjara Hills, Hyderabad 500034", status: "present", qr_generated: true, email_sent: true, avatar: "K" },
  { name: "Ravi Teja", mobile: "9701234507", email: "ravi.teja@gmail.com", city: "Hyderabad", address: "Ameerpet, Hyderabad 500038", status: "registration", qr_generated: false, email_sent: false, avatar: "R" },
  { name: "Bhavya Chowdary", mobile: "9701234508", email: "bhavya.chowdary@gmail.com", city: "Hyderabad", address: "Jubilee Hills, Hyderabad 500033", status: "waiting", qr_generated: true, email_sent: true, avatar: "B" },

  // Delhi (8)
  { name: "Mohit Verma", mobile: "9811234501", email: "mohit.verma@gmail.com", city: "Delhi", address: "Connaught Place, New Delhi 110001", status: "present", qr_generated: true, email_sent: true, avatar: "M" },
  { name: "Neha Gupta", mobile: "9811234502", email: "neha.gupta@gmail.com", city: "Delhi", address: "Lajpat Nagar, New Delhi 110024", status: "selected", qr_generated: true, email_sent: true, avatar: "N" },
  { name: "Tushar Singh", mobile: "9811234503", email: "tushar.singh@gmail.com", city: "Delhi", address: "Dwarka, New Delhi 110075", status: "registration", qr_generated: false, email_sent: false, avatar: "T" },
  { name: "Komal Aggarwal", mobile: "9811234504", email: "komal.aggarwal@gmail.com", city: "Delhi", address: null, status: "waiting", qr_generated: true, email_sent: false, avatar: "K" },
  { name: "Varun Malhotra", mobile: "9811234505", email: "varun.malhotra@gmail.com", city: "Delhi", address: "Saket, New Delhi 110017", status: "selected", qr_generated: true, email_sent: true, avatar: "V" },
  { name: "Ishita Bhatia", mobile: "9811234506", email: "ishita.bhatia@gmail.com", city: "Delhi", address: "Rohini, New Delhi 110085", status: "present", qr_generated: true, email_sent: true, avatar: "I" },
  { name: "Gaurav Chadha", mobile: "9811234507", email: "gaurav.chadha@gmail.com", city: "Delhi", address: "Karol Bagh, New Delhi 110005", status: "registration", qr_generated: false, email_sent: false, avatar: "G" },
  { name: "Simran Kohli", mobile: "9811234508", email: "simran.kohli@gmail.com", city: "Delhi", address: "Greater Kailash, New Delhi 110048", status: "waiting", qr_generated: true, email_sent: true, avatar: "S" },

  // Chennai (6)
  { name: "Karthik Sundaram", mobile: "9843567801", email: "karthik.sundaram@gmail.com", city: "Chennai", address: "T Nagar, Chennai 600017", status: "selected", qr_generated: true, email_sent: true, avatar: "K" },
  { name: "Preethi Raman", mobile: "9843567802", email: "preethi.raman@gmail.com", city: "Chennai", address: "Adyar, Chennai 600020", status: "present", qr_generated: true, email_sent: true, avatar: "P" },
  { name: "Ganesh Iyer", mobile: "9843567803", email: "ganesh.iyer@gmail.com", city: "Chennai", address: "Anna Nagar, Chennai 600040", status: "registration", qr_generated: false, email_sent: false, avatar: "G" },
  { name: "Lavanya Krishnan", mobile: "9843567804", email: "lavanya.krishnan@gmail.com", city: "Chennai", address: null, status: "waiting", qr_generated: true, email_sent: true, avatar: "L" },
  { name: "Dinesh Murugan", mobile: "9843567805", email: "dinesh.murugan@gmail.com", city: "Chennai", address: "Velachery, Chennai 600042", status: "selected", qr_generated: true, email_sent: false, avatar: "D" },
  { name: "Revathi Subramanian", mobile: "9843567806", email: "revathi.subramanian@gmail.com", city: "Chennai", address: "Porur, Chennai 600116", status: "registration", qr_generated: false, email_sent: false, avatar: "R" },
];

async function seed() {
  console.log("🌱 Starting seed...\n");

  try {
    await db.connect();
    console.log("✅ Neon DB connected\n");

    // Clear existing seed data
    await db.query("DELETE FROM users");
    console.log("🗑️  Cleared existing users\n");

    // Reset sync checkpoints
    await db.query(`
      UPDATE admin_settings
      SET google_last_processed_row = 1,
          google_last_processed_timestamp = NULL,
          emergency_last_processed_row = 1,
          emergency_last_processed_timestamp = NULL
    `);
    console.log("🔄 Reset sync checkpoints in admin_settings\n");

    let inserted = 0;

    for (const user of seedUsers) {
      const qrToken = user.qr_generated ? crypto.randomUUID() : null;
      const scanTime = user.status === "present" ? new Date().toISOString() : null;

      await db.query(
        `INSERT INTO users (name, mobile, email, city, address, status, qr_generated, email_sent, avatar, qr_token, scan_time)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          user.name,
          user.mobile,
          user.email,
          user.city,
          user.address,
          user.status,
          user.qr_generated,
          user.email_sent,
          user.avatar,
          qrToken,
          scanTime,
        ]
      );
      inserted++;
    }

    console.log(`📦 ${inserted} users seeded successfully\n`);

    // Verify counts per status
    const statusCounts = await db.query(
      "SELECT status, COUNT(*)::int as count FROM users GROUP BY status ORDER BY status"
    );
    console.log("📊 Status breakdown:");
    for (const row of statusCounts.rows) {
      console.log(`   ${row.status}: ${row.count}`);
    }

    // Verify counts per city
    const cityCounts = await db.query(
      "SELECT city, COUNT(*)::int as count FROM users GROUP BY city ORDER BY count DESC"
    );
    console.log("\n🏙️  City breakdown:");
    for (const row of cityCounts.rows) {
      console.log(`   ${row.city}: ${row.count}`);
    }

    console.log("\n✅ Seed complete!");
  } catch (error) {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  } finally {
    await db.end();
  }
}

seed();
