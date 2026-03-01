// import { NextResponse } from "next/server";
// import { createClient } from "@supabase/supabase-js";

// // Khởi tạo Supabase
// const supabase = createClient(
//   process.env.SUPABASE_URL,
//   process.env.SUPABASE_SERVICE_ROLE_KEY
// );

// export async function GET() {
//   try {
//     // Thống kê người dùng (role = sinhvien)
//     const { count: userCount, error: userError } = await supabase
//       .from("nguoidung")
//       .select("*", { count: "exact" })
//       .neq("vai_tro", "quantri"); // loại bỏ admin

//     if (userError) throw userError;

//     // Thống kê giảng viên (role = giangvien)
//     const { count: teacherCount, error: teacherError } = await supabase
//       .from("nguoidung")
//       .select("*", { count: "exact" })
//       .eq("vai_tro", "giangvien");

//     if (teacherError) throw teacherError;

//     return NextResponse.json({
//       users: userCount || 0,
//       teachers: teacherCount || 0,
//     });
//   } catch (err) {
//     console.error("Lỗi thống kê:", err);
//     return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
//   }
// }
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Khởi tạo Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function GET() {
  try {
    // Kiểm tra biến môi trường
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error("Missing Supabase environment variables");
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    // Thống kê sinh viên - dùng bảng sinhvien
    const { count: studentCount, error: studentError } = await supabase
      .from("sinhvien")
      .select("*", { count: "exact", head: true });

    if (studentError) {
      console.error("Student count error:", studentError);
      throw studentError;
    }

    // Thống kê giảng viên - dùng bảng giangvien
    const { count: teacherCount, error: teacherError } = await supabase
      .from("giangvien")
      .select("*", { count: "exact", head: true });

    if (teacherError) {
      console.error("Teacher count error:", teacherError);
      throw teacherError;
    }

    // Trả về kết quả
    return NextResponse.json({
      users: studentCount || 0,
      teachers: teacherCount || 0,
      total: (studentCount || 0) + (teacherCount || 0)
    });
    
  } catch (err) {
    console.error("Stats API error:", err);
    return NextResponse.json(
      { error: "Lỗi server: " + err.message },
      { status: 500 }
    );
  }
}