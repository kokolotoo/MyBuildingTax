# 🏢 MyBuildingTax

**MyBuildingTax** is a web application that simplifies monthly fee tracking for apartment buildings — no more passing around paper lists every month.

---

## 🚀 Features

- 🔐 **Secure login system** (Firebase Authentication)
- 🧾 **Track and record monthly fees** for each apartment
- 📊 Starting in 2027, payments are accumulated by the device's calendar year in `DataTax/settings.annualIncome`. Free entries add zero. Old annual totals are removed by the old-data cleanup; backups include them in the settings document. Update both mobile and web clients before recording 2027 payments to avoid incomplete totals.
- 📅 When a vacant apartment becomes occupied, fees start in that month; existing records without a start month retain their previous behavior.
- 🧹 Setting residents to zero removes apartment payment files and game results. Account registration is not removed; retry saving zero residents if cleanup fails.
- 🎯 Answer all four monthly game questions correctly to earn a €1 discount; otherwise no new discount is awarded.
- 🏘️ **Apartment registry** – automatically checks which units are registered
- 💰 **Admin panel** for updating tax rates and currency values
- ☁️ **Real-time updates** using Firebase Realtime Database
- 📱 **Responsive design** – works on desktop, tablet, and mobile

---

## 🛠️ Tech Stack

- **React.js** – user interface  
- **Firebase** – authentication, Firestore, and real-time database  
- **CSS / HTML** – layout and styling  
- **Vite** – fast development and build tool

---

## ⚙️ Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/yourusername/MyBuildingTax.git
   cd MyBuildingTax
