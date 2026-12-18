
package com.learnova.student.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.core.io.Resource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.learnova.student.entity.StudyMaterial;
import com.learnova.student.service.StudyMaterialService;

@RestController
@CrossOrigin(origins = "*")
public class StudyMaterialController {

    private final StudyMaterialService materialService;
    private final Path uploadDirectory;

    public StudyMaterialController(
            StudyMaterialService materialService,
            Path uploadDirectory) {

        this.materialService = materialService;
        this.uploadDirectory = uploadDirectory;
    }

    // Convert entity into safe response data
    private Map<String, Object> convertToMap(
            StudyMaterial material) {

        Map<String, Object> data = new HashMap<>();

        data.put("id", material.getId());
        data.put("title", material.getTitle());
        data.put("description", material.getDescription());
        data.put("materialType", material.getMaterialType());
        data.put("fileName", material.getFileName());
        data.put("uploadedAt", material.getUploadedAt());

        if (material.getSubject() != null) {
            data.put("subjectId", material.getSubject().getId());
            data.put("subjectName",
                    material.getSubject().getSubjectName());
        }

        return data;
    }

    // ADMIN: Upload material
    @PostMapping(
        value = "/api/materials/upload",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<?> uploadMaterial(
            @RequestParam String title,
            @RequestParam(required = false) String description,
            @RequestParam String materialType,
            @RequestParam(required = false) Long subjectId,
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {

        try {
            StudyMaterial material =
                    materialService.uploadMaterial(
                            title,
                            description,
                            materialType,
                            subjectId,
                            authentication.getName(),
                            file
                    );

            return ResponseEntity.ok(convertToMap(material));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // ADMIN: View all materials
    @GetMapping("/api/materials")
    public List<Map<String, Object>> getAllMaterials() {

        return materialService.getAllMaterials()
                .stream()
                .map(this::convertToMap)
                .toList();
    }

    // STUDENT: View available materials
    @GetMapping("/api/student/materials")
    public List<Map<String, Object>> getStudentMaterials() {

        return materialService.getAllMaterials()
                .stream()
                .map(this::convertToMap)
                .toList();
    }

    // ADMIN: Download material
    @GetMapping("/api/materials/download/{id}")
    public ResponseEntity<Resource> downloadAdminMaterial(
            @PathVariable Long id) {

        return downloadFile(id);
    }

    // STUDENT: Download material
    @GetMapping("/api/student/materials/download/{id}")
    public ResponseEntity<Resource> downloadStudentMaterial(
            @PathVariable Long id) {

        return downloadFile(id);
    }

    // Common download method
    private ResponseEntity<Resource> downloadFile(Long id) {

        StudyMaterial material =
                materialService.getMaterialById(id);

        Path filePath = uploadDirectory
                .resolve(material.getFilePath())
                .normalize();

        if (!filePath.startsWith(uploadDirectory.normalize())) {
            return ResponseEntity.badRequest().build();
        }

        Resource resource = new FileSystemResource(filePath);

        if (!resource.exists() || !resource.isReadable()) {
            return ResponseEntity.notFound().build();
        }

        String filename = material.getFileName();

        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;

        try {
            String detectedType = Files.probeContentType(filePath);

            if (detectedType != null) {
                mediaType = MediaType.parseMediaType(detectedType);
            }
        } catch (IOException ignored) {
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(
                    HttpHeaders.CONTENT_DISPOSITION,
                    ContentDisposition.attachment()
                            .filename(filename)
                            .build()
                            .toString()
                )
                .body(resource);
    }

    // ADMIN: Delete material
    @DeleteMapping("/api/materials/{id}")
    public ResponseEntity<?> deleteMaterial(
            @PathVariable Long id) {

        try {
            materialService.deleteMaterial(id);

            return ResponseEntity.ok(
                    Map.of("message",
                            "Study material deleted successfully"));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }
}
