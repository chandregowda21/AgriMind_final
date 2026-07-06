-- ============================================================
-- AgriMind — MySQL 8 schema (reference)
-- NOTE: Hibernate creates/updates these tables automatically
-- (spring.jpa.hibernate.ddl-auto=update). This script documents
-- the schema and can be used for manual provisioning.
-- ============================================================

CREATE DATABASE IF NOT EXISTS agrimind
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE agrimind;

CREATE TABLE IF NOT EXISTS users (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(255) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(50)  NOT NULL DEFAULT 'FARMER',
  phone         VARCHAR(20),
  address       TEXT,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS farmers (
  id                BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id           BIGINT NOT NULL UNIQUE,
  land_area         DECIMAL(10,2),
  village           VARCHAR(255),
  district          VARCHAR(255),
  state             VARCHAR(255),
  irrigation_method VARCHAR(100),
  soil_type         VARCHAR(100),
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_farmers_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS crops (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  farmer_id       BIGINT NOT NULL,
  name            VARCHAR(255) NOT NULL,
  season          VARCHAR(100),
  variety         VARCHAR(255),
  growth_duration INT,
  expected_yield  DECIMAL(10,2),
  status          VARCHAR(100) NOT NULL DEFAULT 'GROWING',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_crops_farmer FOREIGN KEY (farmer_id)
    REFERENCES farmers(id) ON DELETE CASCADE,
  INDEX idx_crops_farmer (farmer_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS soil_reports (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  farmer_id       BIGINT NOT NULL,
  ph              DECIMAL(4,2),
  nitrogen        DECIMAL(8,2),
  potassium       DECIMAL(8,2),
  phosphorus      DECIMAL(8,2),
  moisture        DECIMAL(5,2),
  recommendations TEXT,
  report_date     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_soil_farmer FOREIGN KEY (farmer_id)
    REFERENCES farmers(id) ON DELETE CASCADE,
  INDEX idx_soil_farmer (farmer_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS disease_predictions (
  id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
  farmer_id           BIGINT NOT NULL,
  image_url           VARCHAR(500),
  disease_name        VARCHAR(255),
  confidence_score    DECIMAL(5,2),
  suggested_treatment TEXT,
  detected_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_disease_farmer FOREIGN KEY (farmer_id)
    REFERENCES farmers(id) ON DELETE CASCADE,
  INDEX idx_disease_farmer (farmer_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS marketplace_products (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  farmer_id       BIGINT NOT NULL,
  product_name    VARCHAR(255) NOT NULL,
  price           DECIMAL(10,2) NOT NULL,
  quantity        DECIMAL(10,2) NOT NULL,
  unit            VARCHAR(50),
  contact_details VARCHAR(255),
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_product_farmer FOREIGN KEY (farmer_id)
    REFERENCES farmers(id) ON DELETE CASCADE,
  INDEX idx_product_farmer (farmer_id)
) ENGINE=InnoDB;
