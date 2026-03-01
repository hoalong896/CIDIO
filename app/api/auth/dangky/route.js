// import { createClient } from "@supabase/supabase-js";
// import bcrypt from "bcryptjs";

// // Supabase service_role key (chỉ dùng trong backend)
// const supabase = createClient(
//   process.env.SUPABASE_URL,
//   process.env.SUPABASE_SERVICE_ROLE_KEY
// );

// export async function POST(req) {
//   try {
//     const body = await req.json();
//     const {
//       ten_dangnhap,
//       email,
//       mat_khau,
//       ho_ten,
//       so_dien_thoai,
//       ngay_sinh,
//       vai_tro,
//     } = body;

//     // 1️⃣ Kiểm tra các trường bắt buộc
//     if (!ten_dangnhap || !email || !mat_khau || !ho_ten) {
//       return new Response(
//         JSON.stringify({
//           error: "Tên đăng nhập, email, mật khẩu và họ tên là bắt buộc",
//         }),
//         { status: 400 }
//       );
//     }

//     // 2️⃣ Kiểm tra trùng username/email
//     const { data: existingUser, error: checkError } = await supabase
//       .from("nguoidung")
//       .select("ma_nguoidung")
//       .or(`ten_dangnhap.eq.${ten_dangnhap},email.eq.${email}`)
//       .maybeSingle();

//     if (checkError) {
//       console.log("Check existing user error:", checkError);
//       return new Response(JSON.stringify({ error: checkError.message }), { status: 400 });
//     }

//     if (existingUser) {
//       return new Response(JSON.stringify({ error: "Tên đăng nhập hoặc email đã tồn tại" }), { status: 400 });
//     }

//     // 3️⃣ Hash mật khẩu
//     const hashedPassword = await bcrypt.hash(mat_khau, 10);

//     // 4️⃣ Vai trò hợp lệ
//     const validRoles = ["sinhvien", "giangvien", "quantri"];
//     const role = validRoles.includes(vai_tro) ? vai_tro : "sinhvien";

//     // 5️⃣ Insert user vào Supabase
//     const { data, error } = await supabase
//       .from("nguoidung")
//       .insert([{
//         ten_dangnhap,
//         email,
//         mat_khau: hashedPassword,
//         ho_ten,
//         so_dien_thoai,
//         ngay_sinh,
//         vai_tro: role,
//         avatar: null,
//         ngay_tao: new Date(),
//         ngay_capnhat: new Date(),
//       }])
//       .select()
//       .maybeSingle();
// console.log("SUPABASE_URL:", process.env.SUPABASE_URL);
// console.log("SUPABASE_SERVICE_ROLE_KEY:", process.env.SUPABASE_SERVICE_ROLE_KEY ? "OK" : "NULL");

//     if (error) {
//       console.log("Insert error:", error);
//       return new Response(JSON.stringify({ error: error.message }), { status: 400 });
//     }

//     return new Response(JSON.stringify({ message: "Đăng ký thành công", user: data }), { status: 201 });

//   } catch (err) {
//     console.log("Server error:", err);
//     return new Response(JSON.stringify({ error: "Lỗi server: " + err.message }), { status: 500 });
//   }
  
// }
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(req) {
  try {
    const body = await req.json();
    const {
      ten_dangnhap,
      email,
      mat_khau,
      ho_ten,
      so_dien_thoai,
      ngay_sinh,
      vai_tro,
    } = body;

    // 1️⃣ Kiểm tra các trường bắt buộc
    if (!ten_dangnhap || !email || !mat_khau || !ho_ten) {
      return NextResponse.json({
        error: "Tên đăng nhập, email, mật khẩu và họ tên là bắt buộc",
      }, { status: 400 });
    }

    // 2️⃣ Xác định bảng cần kiểm tra
    const tableName = vai_tro === "giangvien" ? "giangvien" : "sinhvien";
    
    // 3️⃣ Kiểm tra trùng username/email
    const { data: existingUser, error: checkError } = await supabase
      .from(tableName)
      .select(vai_tro === "giangvien" ? "ma_giangvien" : "ma_sinhvien")
      .or(`ten_dangnhap.eq.${ten_dangnhap},email.eq.${email}`)
      .maybeSingle();

    if (checkError) {
      console.log("Check existing user error:", checkError);
      return NextResponse.json({ error: checkError.message }, { status: 400 });
    }

    if (existingUser) {
      return NextResponse.json({ error: "Tên đăng nhập hoặc email đã tồn tại" }, { status: 400 });
    }

    // 4️⃣ Hash mật khẩu
    const hashedPassword = await bcrypt.hash(mat_khau, 10);

    // 5️⃣ Insert user vào bảng phù hợp
    let data, error;

    if (vai_tro === "giangvien") {
      // Insert vào bảng giangvien
      const result = await supabase
        .from("giangvien")
        .insert([{
          ten_dangnhap,
          email,
          mat_khau: hashedPassword,
          ten_giangvien: ho_ten,
          so_dien_thoai,
          ngay_sinh,
          vai_tro: "giangvien",
          avatar: null,
          ngay_tao: new Date(),
          ngay_capnhat: new Date(),
        }])
        .select()
        .maybeSingle();
      
      data = result.data;
      error = result.error;
    } else {
      // Insert vào bảng sinhvien (mặc định)
      const result = await supabase
        .from("sinhvien")
        .insert([{
          ten_dangnhap,
          email,
          mat_khau: hashedPassword,
          ten_sinhvien: ho_ten,
          so_dien_thoai,
          ngay_sinh,
          vai_tro: "sinhvien",
          avatar: null,
          ngay_tao: new Date(),
          ngay_capnhat: new Date(),
        }])
        .select()
        .maybeSingle();
      
      data = result.data;
      error = result.error;
    }

    if (error) {
      console.log("Insert error:", error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ 
      message: "Đăng ký thành công", 
      user: data,
      vai_tro: vai_tro 
    }, { status: 201 });

  } catch (err) {
    console.log("Server error:", err);
    return NextResponse.json({ error: "Lỗi server: " + err.message }, { status: 500 });
  }
}