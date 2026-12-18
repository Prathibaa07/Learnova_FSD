
package com.learnova.student.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.learnova.student.entity.StudyMaterial;
import com.learnova.student.entity.Subject;
import com.learnova.student.entity.User;
import com.learnova.student.repository.StudyMaterialRepository;
import com.learnova.student.repository.SubjectRepository;
import com.learnova.student.repository.UserRepository;

@Service
public class StudyMaterialService {

    private final StudyMaterialRepository materialRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;
    private final Path uploadDirectory;

    public StudyMaterialService(
            StudyMaterialRepository materialRepository,
            SubjectRepository subjectRepository,
            UserRepository userRepository,
            Path uploadDirectory) {

        this.materialRepository = materialRepository;
        this.subjectRepository = subjectRepository;
        this.userRepository = userRepository;
        this.uploadDirectory = uploadDirectory;
    }

    // Upload study material
    @Transactional
    public StudyMaterial uploadMaterial(
            String title,
            String description,
            String materialType,
            Long subjectId,
            String username,
            MultipartFile file) {

        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("Title is required");
        }

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a file");
        }

        if (file.getSize() > 10 * 1024 * 1024) {
            throw new IllegalArgumentException(
                    "File size must not exceed 10 MB");
        }

        String originalName = file.getOriginalFilename();

        if (originalName == null || originalName.isBlank()) {
            throw new IllegalArgumentException("Invalid file name");
        }

        String extension = originalName.substring(
                originalName.lastIndexOf('.') + 1
        ).toLowerCase();

        List<String> allowedExtensions = List.of(
                "pdf", "doc", "docx", "ppt", "pptx"
        );

        if (!allowedExtensions.contains(extension)) {
            throw new IllegalArgumentException(
                    "Only PDF, DOC, DOCX, PPT and PPTX are allowed");
        }

        StudyMaterial.MaterialType type;

        try {
            type = StudyMaterial.MaterialType.valueOf(
                    materialType.toUpperCase());
        } catch (Exception e) {
            throw new IllegalArgumentException(
                    "Invalid material type");
        }

        User admin = userRepository.findByUsername(username)
                .orElseThrow(() ->
                        new IllegalArgumentException("Admin not found"));

        Subject subject = null;

        if (subjectId != null) {
            subject = subjectRepository.findById(subjectId)
                    .orElseThrow(() ->
                            new IllegalArgumentException("Subject not found"));
        }

        String storedName = UUID.randomUUID() + "." + extension;
        Path destination = uploadDirectory.resolve(storedName);

        try {
            Files.copy(file.getInputStream(), destination,
                    StandardCopyOption.COPY_ATTRIBUTES);
        } catch (IOException e) {
            throw new RuntimeException("File upload failed", e);
        }

        try {
            StudyMaterial material = new StudyMaterial();

            material.setTitle(title);
            material.setDescription(description);
            material.setMaterialType(type);
            material.setFileName(originalName);
            material.setFilePath(storedName);
            material.setSubject(subject);
            material.setUploadedBy(admin);

            return materialRepository.save(material);

        } catch (RuntimeException e) {
            try {
                Files.deleteIfExists(destination);
            } catch (IOException ignored) {
            }
            throw e;
        }
    }

    // Get all materials
    public List<StudyMaterial> getAllMaterials() {
        return materialRepository.findAll();
    }

    // Get material by ID
    public StudyMaterial getMaterialById(Long id) {
        return materialRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Material not found"));
    }

    // Get materials by subject
    public List<StudyMaterial> getMaterialsBySubject(Long subjectId) {
        return materialRepository.findBySubjectId(subjectId);
    }

    // Delete material and its file
    @Transactional
    public void deleteMaterial(Long id) {

        StudyMaterial material = getMaterialById(id);

        Path file = uploadDirectory
                .resolve(material.getFilePath())
                .normalize();

        if (!file.getParent().equals(uploadDirectory.normalize())) {
            throw new IllegalArgumentException("Invalid file path");
        }

        try {
            Files.deleteIfExists(file);
        } catch (IOException e) {
            throw new RuntimeException("Could not delete document", e);
        }

        materialRepository.delete(material);
    }
}
