// import { createClient } from "@supabase/supabase-js";
// import bcrypt from "bcryptjs";
// import jwt from "jsonwebtoken";
// import { NextResponse } from "next/server";

// // Khởi tạo Supabase backend client
// const supabase = createClient(
//   process.env.SUPABASE_URL,
//   process.env.SUPABASE_SERVICE_ROLE_KEY
// );

// export async function POST(req) {
//   try {
//     // Lấy dữ liệu từ body
//     const body = await req.json().catch(() => ({}));
//     const { ten_dangnhap, mat_khau } = body;

//     // 1️⃣ Kiểm tra dữ liệu bắt buộc
//     if (!ten_dangnhap || !mat_khau) {
//       return NextResponse.json({ error: "Tên đăng nhập và mật khẩu là bắt buộc" }, { status: 400 });
//     }

//     // 2️⃣ Tìm user theo tên đăng nhập
//     const { data: user, error } = await supabase
//       .from("nguoidung")
//       .select("*")
//       .eq("ten_dangnhap", ten_dangnhap)
//       .maybeSingle(); // tránh lỗi nếu không có user

//     if (error) {
//       console.error("Supabase error:", error);
//       return NextResponse.json({ error: "Lỗi kết nối cơ sở dữ liệu" }, { status: 500 });
//     }

//     if (!user) {
//       return NextResponse.json({ error: "Tên đăng nhập hoặc mật khẩu không đúng" }, { status: 401 });
//     }

//     // 3️⃣ So sánh mật khẩu
//     const isMatch = await bcrypt.compare(mat_khau, user.mat_khau);
//     if (!isMatch) {
//       return NextResponse.json({ error: "Tên đăng nhập hoặc mật khẩu không đúng" }, { status: 401 });
//     }

//     // 4️⃣ Sinh JWT token
//     if (!process.env.JWT_SECRET) {
//       return NextResponse.json({ error: "JWT_SECRET chưa được cấu hình" }, { status: 500 });
//     }

//     const token = jwt.sign(
//       { userId: user.ma_nguoidung, vai_tro: user.vai_tro },
//       process.env.JWT_SECRET,
//       { expiresIn: "7d" }
//     );

//     // 5️⃣ Trả dữ liệu user + token
//     return NextResponse.json(
//       {
//         token,
//         user: {
//           ma_nguoidung: user.ma_nguoidung,
//           ten_dangnhap: user.ten_dangnhap,
//           ho_ten: user.ho_ten,
//           email: user.email,
//           vai_tro: user.vai_tro,
//           avatar: user.avatar || null,
//         },
//       },
//       { status: 200 }
//     );
//   } catch (err) {
//     console.error("Server error:", err);
//     return NextResponse.json({ error: "Lỗi server: " + err.message }, { status: 500 });
//   }
// }
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";

// Khởi tạo Supabase backend client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(req) {
  try {
    // Lấy dữ liệu từ body
    const body = await req.json().catch(() => ({}));
    const { ten_dangnhap, mat_khau } = body;

    // 1️⃣ Kiểm tra dữ liệu bắt buộc
    if (!ten_dangnhap || !mat_khau) {
      return NextResponse.json({ error: "Tên đăng nhập và mật khẩu là bắt buộc" }, { status: 400 });
    }

    // 2️⃣ Tìm user trong bảng sinhvien trước
    const { data: sinhvien, error: svError } = await supabase
      .from("sinhvien")
      .select("*")
      .eq("ten_dangnhap", ten_dangnhap)
      .maybeSingle();

    if (svError) {
      console.error("Supabase error (sinhvien):", svError);
    }

    // 3️⃣ Nếu không có trong sinhvien, tìm trong bảng giangvien
    let user = sinhvien;
    let vaiTro = "sinhvien";
    
    if (!user) {
      const { data: giangvien, error: gvError } = await supabase
        .from("giangvien")
        .select("*")
        .eq("ten_dangnhap", ten_dangnhap)
        .maybeSingle();
      
      if (gvError) {
        console.error("Supabase error (giangvien):", gvError);
      }
      
      user = giangvien;
      vaiTro = "giangvien";
    }

    // 4️⃣ Kiểm tra user có tồn tại không
    if (!user) {
      return NextResponse.json({ error: "Tên đăng nhập hoặc mật khẩu không đúng" }, { status: 401 });
    }

    // 5️⃣ So sánh mật khẩu
    const isMatch = await bcrypt.compare(mat_khau, user.mat_khau);
    if (!isMatch) {
      return NextResponse.json({ error: "Tên đăng nhập hoặc mật khẩu không đúng" }, { status: 401 });
    }

    // 6️⃣ Sinh JWT token
    if (!process.env.JWT_SECRET) {
      return NextResponse.json({ error: "JWT_SECRET chưa được cấu hình" }, { status: 500 });
    }

    // Lấy ID phù hợp theo bảng
    const userId = vaiTro === "giangvien" ? user.ma_giangvien : user.ma_sinhvien;

    const token = jwt.sign(
      { 
        userId: userId,
        vai_tro: vaiTro,
        // Thêm thông tin để phân biệt bảng
        bang: vaiTro === "giangvien" ? "giangvien" : "sinhvien"
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // 7️⃣ Trả dữ liệu user + token
    return NextResponse.json(
      {
        token,
        user: {
          ma_nguoidung: userId, // Giữ tên cũ cho tương thích
          ma_sinhvien: vaiTro === "sinhvien" ? user.ma_sinhvien : null,
          ma_giangvien: vaiTro === "giangvien" ? user.ma_giangvien : null,
          ten_dangnhap: user.ten_dangnhap,
          ho_ten: vaiTro === "giangvien" ? user.ten_giangvien : user.ten_sinhvien,
          email: user.email,
          vai_tro: vaiTro,
          avatar: user.avatar || null,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("Server error:", err);
    return NextResponse.json({ error: "Lỗi server: " + err.message }, { status: 500 });
  }
}