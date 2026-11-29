
const dotenv = require("dotenv");
dotenv.config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");

const School = require("../models/School");
const Class = require("../models/Class");
const Stream = require("../models/Stream");
const Subject = require("../models/Subject");
const Chapter = require("../models/Chapter");

const syllabus = require("../data/syllabus.json");

const SCHOOL_SLUGS = ["knhs", "phskandsar"];

const seedSyllabus = async () => {
  try {
    // 1. Connect MongoDB
    await connectDB();

    // 2. Validate syllabus JSON
    if (!Array.isArray(syllabus) || syllabus.length === 0) {
      throw new Error("Syllabus JSON खाली है या गलत Format में है");
    }

    // 3. Find both active schools
    const schools = await School.find({
      slug: { $in: SCHOOL_SLUGS },
      isActive: true
    });

    if (schools.length !== SCHOOL_SLUGS.length) {
      throw new Error(
        "Both active schools (knhs and phskandsar) must exist in the database."
      );
    }

    let totalSubjects = 0;
    let totalChapters = 0;

    // 4. Import syllabus separately for each school
    for (const school of schools) {
      console.log("--------------------------------");
      console.log(`Importing syllabus: ${school.name}`);

      let subjectCount = 0;
      let chapterCount = 0;

      for (const classData of syllabus) {
        const { classNumber, subjects, streams } = classData;

        if (
          !Number.isInteger(classNumber) ||
          classNumber < 1 ||
          classNumber > 12
        ) {
          throw new Error("Invalid classNumber");
        }

        // 5. Find class within this school
        const selectedClass = await Class.findOne({
          schoolId: school._id,
          classNumber,
          isActive: true
        });

        if (!selectedClass) {
          throw new Error(
            `${school.slug}: Class ${classNumber} Database में नहीं मिली`
          );
        }

        // 6. Classes 11 and 12
        if (selectedClass.hasStreams) {
          if (!Array.isArray(streams)) {
            throw new Error(
              `Class ${classNumber} के लिए streams Array जरूरी है`
            );
          }

          for (const streamData of streams) {
            if (!streamData.name) {
              throw new Error(
                `Class ${classNumber}: Stream name missing`
              );
            }

            const selectedStream = await Stream.findOne({
              schoolId: school._id,
              name: streamData.name,
              classId: selectedClass._id,
              isActive: true
            });

            if (!selectedStream) {
              throw new Error(
                `${school.slug}: Class ${classNumber}: ${streamData.name} Stream नहीं मिली`
              );
            }

            await saveSubjects(
              streamData.subjects,
              selectedClass,
              selectedStream,
              school._id
            );
          }
        }

        // 7. Classes 1 to 10
        else {
          if (!Array.isArray(subjects)) {
            throw new Error(
              `Class ${classNumber} के लिए subjects Array जरूरी है`
            );
          }

          await saveSubjects(
            subjects,
            selectedClass,
            null,
            school._id
          );
        }
      }

      totalSubjects += subjectCount;
      totalChapters += chapterCount;

      console.log(`${school.slug} syllabus import completed`);
      console.log("Subjects:", subjectCount);
      console.log("Chapters:", chapterCount);

      // 8. Save subjects and chapters
      async function saveSubjects(
        subjects,
        selectedClass,
        selectedStream,
        schoolId
      ) {
        if (!Array.isArray(subjects)) {
          throw new Error("Subjects Array सही नहीं है");
        }

        for (const subjectData of subjects) {
          if (
            !subjectData.name ||
            !Array.isArray(subjectData.chapters)
          ) {
            throw new Error("Subject या Chapters का Data गलत है");
          }

          const streamId = selectedStream
            ? selectedStream._id
            : null;

          // 9. Create/update school-specific subject
          const subject = await Subject.findOneAndUpdate(
            {
              schoolId,
              name: subjectData.name,
              classId: selectedClass._id,
              streamId
            },
            {
              $set: {
                schoolId,
                key: subjectData.key || null,
                name: subjectData.name,
                icon: subjectData.icon || "",
                classId: selectedClass._id,
                streamId,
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

          subjectCount++;

          // 10. Create/update chapters
          for (const chapterData of subjectData.chapters) {
            if (
              !chapterData.title ||
              !Number.isInteger(chapterData.chapterNumber) ||
              chapterData.chapterNumber < 1
            ) {
              throw new Error(
                `Invalid Chapter in Subject: ${subjectData.name}`
              );
            }

            await Chapter.findOneAndUpdate(
              {
                schoolId,
                subjectId: subject._id,
                chapterNumber: chapterData.chapterNumber
              },
              {
                $set: {
                  schoolId,
                  title: chapterData.title,
                  chapterNumber: chapterData.chapterNumber,
                  book: chapterData.book || null,
                  subjectId: subject._id,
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

            chapterCount++;
          }
        }
      }
    }

    console.log("--------------------------------");
    console.log("EduPortal Multi-School Syllabus Import Complete");
    console.log("Total Schools:", schools.length);
    console.log("Total Subjects:", totalSubjects);
    console.log("Total Chapters:", totalChapters);
    console.log("--------------------------------");

  } catch (error) {
    console.error("Syllabus Import Error:", error);
    process.exitCode = 1;

  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

seedSyllabus();
