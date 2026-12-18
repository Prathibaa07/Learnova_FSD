
package com.learnova.student.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.learnova.student.entity.StudyMaterial;
import com.learnova.student.entity.StudyMaterial.MaterialType;

@Repository
public interface StudyMaterialRepository
        extends JpaRepository<StudyMaterial, Long> {

    // Get materials by type
    List<StudyMaterial> findByMaterialType(MaterialType materialType);

    // Get materials by subject
    List<StudyMaterial> findBySubjectId(Long subjectId);

    // Get materials by subject and type
    List<StudyMaterial> findBySubjectIdAndMaterialType(
            Long subjectId,
            MaterialType materialType
    );

    // Search materials by title
    List<StudyMaterial> findByTitleContainingIgnoreCase(
            String title
    );
}
