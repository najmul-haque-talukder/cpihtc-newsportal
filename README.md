# কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব — React + Express + MongoDB
1. `cp .env.example .env` → `MONGODB_URI` (MongoDB Atlas) ও `JWT_SECRET` দিন।
2. `npm install`
3. অ্যাডমিন তৈরি (পাসওয়ার্ড শুধু এই কমান্ডে দিন, কোথাও সংরক্ষিত হয় না; hash হয়ে DB-তে যায়):
   `ADMIN_PASSWORD='কমপক্ষে-১০-অক্ষর' npm run create-admin` (নমুনা কনটেন্টসহ: `SEED_DEMO=1` যোগ করুন)
4. ডেভ: দুই টার্মিনালে `npm run dev:server` ও `npm run dev` → http://localhost:5173, অ্যাডমিন `/admin`
5. প্রোডাকশন: `npm run build && npm start` (একই সার্ভার সাইট ও API দুটোই চালায়)
ছবি `server/uploads`-এ জমে (বা `UPLOAD_DIR`)। Render/Railway-তে persistent disk লাগবে, নইলে ছবি হারাবে।
