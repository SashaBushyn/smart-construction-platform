package com.smartconstruction.project.contact;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "project_contacts")
public class ProjectContact {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "project_id", nullable = false)
    private Long projectId;

    @Column(nullable = false)
    private String name;

    @Column(name = "company_name")
    private String companyName;

    @Column(nullable = false, length = 320)
    private String email;

    @Column(length = 50)
    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(name = "contact_type", nullable = false, length = 30)
    private ProjectContactType type;

    @Column(name = "is_primary", nullable = false)
    private boolean primaryContact;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ProjectContact() {
        // JPA
    }

    public ProjectContact(Long projectId, String name, String companyName, String email,
                          String phone, ProjectContactType type, boolean primaryContact) {
        this.projectId = projectId;
        this.name = name;
        this.companyName = companyName;
        this.email = email;
        this.phone = phone;
        this.type = type;
        this.primaryContact = primaryContact;
    }

    @PrePersist
    void onPrePersist() {
        Instant now = Instant.now();
        createdAt = createdAt == null ? now : createdAt;
        updatedAt = now;
    }

    @PreUpdate
    void onPreUpdate() {
        updatedAt = Instant.now();
    }

    public void update(String name, String companyName, String email, String phone,
                       ProjectContactType type, boolean primaryContact) {
        this.name = name;
        this.companyName = companyName;
        this.email = email;
        this.phone = phone;
        this.type = type;
        this.primaryContact = primaryContact;
    }

    public void makePrimary() {
        this.primaryContact = true;
    }

    public Long getId() {
        return id;
    }

    public Long getProjectId() {
        return projectId;
    }

    public String getName() {
        return name;
    }

    public String getCompanyName() {
        return companyName;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public ProjectContactType getType() {
        return type;
    }

    public boolean isPrimaryContact() {
        return primaryContact;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
