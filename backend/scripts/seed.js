
const dotenv = require("dotenv");
dotenv.config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");

const School = require("../models/School");
const Class = require("../models/Class");
const Stream = require("../models/Stream");

const SCHOOL_SLUGS = ["knhs", "phskandsar"];

const seedDatabase = async () => {
  try {
    // 1. Connect MongoDB
    await connectDB();

    console.log("Starting EduPortal Multi-School Seed...");

    // 2. Find both active schools
    const schools = await School.find({
      slug: { $in: SCHOOL_SLUGS },
      isActive: true
    });

    if (schools.length !== SCHOOL_SLUGS.length) {
      throw new Error(
        "Both active schools (knhs and phskandsar) must exist in the database."
      );
    }

    let totalClasses = 0;
    let totalStreams = 0;

    // 3. Seed classes and streams separately for each school
    for (const school of schools) {
      console.log("--------------------------------");
      console.log(`Seeding School: ${school.name}`);
      console.log(`School ID: ${school._id}`);

      const classDocuments = [];

      // 4. Create Classes 1 to 12
      for (let number = 1; number <= 12; number++) {
        const classData = await Class.findOneAndUpdate(
          {
            schoolId: school._id,
            classNumber: number
          },
          {
            $set: {
              schoolId: school._id,
              classNumber: number,
              name: `Class ${number}`,
              hasStreams: number === 11 || number === 12,
              isActive: true
            }
          },
          {
            new: true,
            upsert: true,
            runValidators: true,
            setDefaultsOnInsert: true
          }
        );

        classDocuments.push(classData);
        totalClasses++;

        console.log(`${school.slug} - Class ${number} saved`);
      }

      // 5. Create Streams for Classes 11 and 12
      const streamNames = [
        "Arts",
        "Science",
        "Commerce"
      ];

      for (const classNumber of [11, 12]) {
        const selectedClass = classDocuments.find(
          item => item.classNumber === classNumber
        );

        for (const streamName of streamNames) {
          await Stream.findOneAndUpdate(
            {
              schoolId: school._id,
              classId: selectedClass._id,
              name: streamName
            },
            {
              $set: {
                schoolId: school._id,
                classId: selectedClass._id,
                name: streamName,
                isActive: true
              }
            },
            {
              new: true,
              upsert: true,
              runValidators: true,
              setDefaultsOnInsert: true
            }
          );

          totalStreams++;

          console.log(
            `${school.slug} - Class ${classNumber} - ${streamName} saved`
          );
        }
      }
    }

    console.log("--------------------------------");
    console.log("EduPortal Multi-School Seed Completed!");
    console.log(`Total Schools: ${schools.length}`);
    console.log(`Total Classes: ${totalClasses}`);
    console.log(`Total Streams: ${totalStreams}`);
    console.log("--------------------------------");

  } catch (error) {
    console.error("Seed Error:", error);
    process.exitCode = 1;

  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

seedDatabase();
