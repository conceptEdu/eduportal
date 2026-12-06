
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const loginTeacher = async (req, res) => {
  try {
    const { email, password } = req.body;
    const schoolId = req.schoolId;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School identification required"
      });
    }

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "JWT_SECRET is not configured"
      });
    }

    const user = await User.findOne({
      schoolId,
      email: email.trim().toLowerCase(),
      role: { $in: ["teacher", "admin"] },
      isActive: true
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      {
        userId: user._id.toString(),
        role: user.role,
        schoolId: user.schoolId.toString()
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        schoolId: user.schoolId
      }
    });

  } catch (error) {
    console.error("Teacher Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during login"
    });
  }
};

const createTeacher = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const schoolId = req.schoolId;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School identification required"
      });
    }

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required"
      });
    }

    if (name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must have at least 2 characters"
      });
    }

    if (password.length < 12) {
      return res.status(400).json({
        success: false,
        message: "Password must have at least 12 characters"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      schoolId,
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered in this school"
      });
    }

    const hashedPassword = await bcrypt.hash(
      password,
      12
    );

    const teacher = await User.create({
      schoolId,
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "teacher",
      isActive: true
    });

    return res.status(201).json({
      success: true,
      message: "Teacher created successfully",
      data: {
        id: teacher._id,
        name: teacher.name,
        email: teacher.email,
        role: teacher.role,
        schoolId: teacher.schoolId
      }
    });

  } catch (error) {
    console.error("Create Teacher Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Teacher already exists in this school"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create teacher"
    });
  }
};

const loginStudent = async (req, res) => {
  try {
    const { mobile, password } = req.body;
    const schoolId = req.schoolId;

    if (!schoolId) {
      return res.status(400).json({
        success: false,
        message: "School identification required"
      });
    }

    if (!mobile || !password) {
      return res.status(400).json({
        success: false,
        message: "Mobile number and password are required"
      });
    }

    const cleanMobile = String(mobile).replace(/\D/g, "");

    if (!/^[0-9]{10}$/.test(cleanMobile)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 10-digit mobile number"
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "JWT_SECRET is not configured"
      });
    }

    const student = await User.findOne({
      schoolId,
      mobile: cleanMobile,
      role: "student",
      isActive: true
    })
      .select("+password")
      .populate("selectedSubjects", "name key");

    if (!student) {
      return res.status(401).json({
        success: false,
        message: "Invalid mobile number or password"
      });
    }

    const isMatch = await bcrypt.compare(
      String(password),
      student.password
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid mobile number or password"
      });
    }

    const token = jwt.sign(
      {
        userId: student._id.toString(),
        role: student.role,
        schoolId: student.schoolId.toString()
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      success: true,
      message: "Student login successful",
      token,
      student: {
        id: student._id,
        name: student.name,
        admissionNumber: student.admissionNumber,
        mobile: student.mobile,
        role: student.role,
        schoolId: student.schoolId,
        classId: student.classId,
        sectionId: student.sectionId,
        streamId: student.streamId,
        selectedSubjects: student.selectedSubjects || []
      }
    });

  } catch (error) {
    console.error("Student Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during student login"
    });
  }
};

module.exports = {
  loginTeacher,
  createTeacher,
  loginStudent
};
