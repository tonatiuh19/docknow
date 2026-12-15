-- phpMyAdmin SQL Dump
-- version 5.2.2
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Jul 14, 2026 at 07:01 PM
-- Server version: 5.7.44-48
-- PHP Version: 8.3.31

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: TiDB Cloud Serverless `docknow` (production + development; see AGENTS.md).
-- The old HostGator MySQL (alanchat_docknow) is retired: Vercel Production moved to TiDB on 2026-11-30.
--

DELIMITER $$
--
-- Procedures
--
$$

$$

$$

$$

$$

DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `amenity_types`
--

CREATE TABLE `amenity_types` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `icon` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `category` enum('utility','facility','service') COLLATE utf8mb4_unicode_ci DEFAULT 'facility',
  `is_active` tinyint(1) DEFAULT '1',
  `name_es` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `amenity_types`
--

INSERT INTO `amenity_types` (`id`, `name`, `slug`, `icon`, `category`, `is_active`) VALUES
(1, 'Electricity', 'electricity', 'FiZap', 'utility', 1),
(2, 'Water', 'water', 'FiDroplet', 'utility', 1),
(3, 'WiFi', 'wifi', 'FiWifi', 'utility', 1),
(4, 'Fuel', 'fuel', 'MdLocalGasStation', 'service', 1),
(5, 'Restrooms', 'restrooms', 'MdWc', 'facility', 1),
(6, 'Showers', 'showers', 'MdShower', 'facility', 1),
(7, 'Security', 'security', 'FiShield', 'service', 1),
(8, 'Restaurant', 'restaurant', 'FiCoffee', 'facility', 1),
(9, 'Laundry', 'laundry', 'MdLocalLaundryService', 'facility', 1),
(10, 'Parking', 'parking', 'MdLocalParking', 'facility', 1);

-- --------------------------------------------------------

--
-- Table structure for table `anchorages`
--

CREATE TABLE `anchorages` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `anchorage_type_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `latitude` decimal(10,8) NOT NULL,
  `longitude` decimal(11,8) NOT NULL,
  `max_depth_meters` decimal(8,2) DEFAULT NULL,
  `min_depth_meters` decimal(8,2) DEFAULT NULL,
  `capacity` int(10) UNSIGNED DEFAULT NULL,
  `price_per_day` decimal(10,2) DEFAULT NULL,
  `protection_level` enum('excellent','good','moderate','poor') COLLATE utf8mb4_unicode_ci DEFAULT 'good',
  `is_available` tinyint(1) DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `anchorages`
--

INSERT INTO `anchorages` (`id`, `marina_id`, `anchorage_type_id`, `name`, `description`, `latitude`, `longitude`, `max_depth_meters`, `min_depth_meters`, `capacity`, `price_per_day`, `protection_level`, `is_available`, `created_at`, `updated_at`) VALUES
(9, 10, 1, 'Golden Gate Protected Anchorage', 'Well-protected anchorage with stunning Golden Gate Bridge views, suitable for overnight stays', 37.80293000, -122.44377000, 18.00, 12.00, 25, 45.00, 'excellent', 1, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(10, 10, 3, 'Richardson Bay Anchorage', 'Popular bay anchorage with good protection from prevailing winds', 37.86150000, -122.48500000, 15.00, 8.00, 40, 35.00, 'good', 1, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(11, 11, 2, 'Tampa Bay Open Anchorage', 'Open water anchorage with easy Gulf access, great for fishing', 27.94552000, -82.52053000, 12.00, 6.00, 30, 25.00, 'moderate', 1, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(12, 11, 3, 'Hillsborough Bay Anchorage', 'Sheltered bay anchorage perfect for weekend getaways', 27.92000000, -82.46000000, 10.00, 4.00, 20, 30.00, 'good', 1, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(13, 12, 4, 'Government Cut Anchorage', 'Premium harbor anchorage with concierge services available', 25.76135000, -80.13505000, 20.00, 15.00, 15, 85.00, 'excellent', 1, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(14, 12, 1, 'Star Island Anchorage', 'Exclusive protected anchorage for luxury vessels', 25.78335000, -80.15005000, 25.00, 18.00, 10, 120.00, 'excellent', 1, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(15, 13, 2, 'Galveston Bay Anchorage', 'Open anchorage with excellent fishing access to Gulf waters', 29.31265000, -94.79288000, 8.00, 3.00, 35, 20.00, 'moderate', 1, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(16, 13, 3, 'Offats Bayou Anchorage', 'Protected bayou anchorage ideal for sport fishing boats', 29.29500000, -94.82000000, 6.00, 2.00, 25, 22.00, 'good', 1, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(17, 14, 1, 'Elliott Bay Anchorage', 'Protected anchorage with stunning mountain and city views', 47.63854000, -122.39146000, 30.00, 20.00, 30, 40.00, 'excellent', 1, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(18, 14, 3, 'Puget Sound Anchorage', 'Popular sailing anchorage with access to pristine cruising grounds', 47.65000000, -122.35000000, 45.00, 25.00, 50, 35.00, 'good', 1, '2026-02-14 05:07:02', '2026-02-14 05:07:02');

-- --------------------------------------------------------

--
-- Table structure for table `anchorage_types`
--

CREATE TABLE `anchorage_types` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `icon` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `anchorage_types`
--

INSERT INTO `anchorage_types` (`id`, `name`, `slug`, `description`, `icon`, `is_active`) VALUES
(1, 'Protected Anchorage', 'protected', 'Well-protected from wind and waves', '🛡️', 1),
(2, 'Open Anchorage', 'open', 'Exposed to weather conditions', '🌊', 1),
(3, 'Bay Anchorage', 'bay', 'Anchoring in a bay or cove', '🏖️', 1),
(4, 'Harbor Anchorage', 'harbor', 'Within harbor limits', '⚓', 1),
(5, 'Emergency Anchorage', 'emergency', 'For emergency use only', '🚨', 1);

-- --------------------------------------------------------

--
-- Table structure for table `app_versions`
--

CREATE TABLE `app_versions` (
  `id` int(10) UNSIGNED NOT NULL,
  `platform` enum('ios','android') COLLATE utf8mb4_unicode_ci NOT NULL,
  `min_version` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Minimum version required (e.g. 1.2.0). Users below this are force-updated.',
  `latest_version` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Current latest released version.',
  `force_update` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'When 1, users below min_version cannot dismiss the update prompt.',
  `update_message` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Optional custom message shown in the update modal.',
  `store_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Deep link to App Store or Play Store listing.',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `app_versions`
--

INSERT INTO `app_versions` (`id`, `platform`, `min_version`, `latest_version`, `force_update`, `update_message`, `store_url`, `created_at`, `updated_at`) VALUES
(1, 'ios', '1.0.1', '1.0.1', 1, NULL, 'https://apps.apple.com/mx/app/docknow-dock-slip/id6758510922?l=en-GB', '2026-05-04 19:28:45', '2026-05-04 20:24:20'),
(2, 'android', '1.0.0', '1.0.0', 0, NULL, 'https://play.google.com/store/apps/details?id=com.docknow.app', '2026-05-04 19:28:45', '2026-05-04 19:28:45');

-- --------------------------------------------------------

--
-- Table structure for table `blocked_dates`
--

CREATE TABLE `blocked_dates` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `slip_id` int(10) UNSIGNED DEFAULT NULL,
  `blocked_date` date NOT NULL,
  `reason` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT 'Unavailable',
  `created_by` int(10) UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `start_time` time DEFAULT NULL COMMENT 'If NULL, blocked all day',
  `end_time` time DEFAULT NULL COMMENT 'If NULL, blocked all day',
  `is_all_day` tinyint(1) DEFAULT '1' COMMENT '1 = all day, 0 = specific time range'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `boats`
--

CREATE TABLE `boats` (
  `id` int(10) UNSIGNED NOT NULL,
  `owner_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `model` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `manufacturer` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `boat_type_id` int(10) UNSIGNED DEFAULT NULL,
  `year` year(4) DEFAULT NULL,
  `length_meters` decimal(8,2) NOT NULL,
  `width_meters` decimal(8,2) DEFAULT NULL,
  `draft_meters` decimal(8,2) DEFAULT NULL,
  `home_marina` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `registration_number` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `insurance_provider` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `insurance_policy_number` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `insurance_expires_on` date DEFAULT NULL COMMENT 'Policy expiration date for ops alerts',
  `photo_url` varchar(1024) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'CDN URL of the boat primary photo',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `boats`
--

INSERT INTO `boats` (`id`, `owner_id`, `name`, `model`, `manufacturer`, `boat_type_id`, `year`, `length_meters`, `width_meters`, `draft_meters`, `home_marina`, `registration_number`, `insurance_provider`, `insurance_policy_number`, `photo_url`, `is_active`, `created_at`, `updated_at`) VALUES
(2, 7, 'Boat Test', 'Mustang Ocean', 'Ford', 3, '2025', 6.00, 3.00, 1.00, NULL, NULL, NULL, NULL, NULL, 1, '2026-02-14 05:56:20', '2026-02-14 05:56:20'),
(6, 26, 'Boat test name', '2025', 'Ventas', 3, '2020', 6.00, 3.00, 1.00, NULL, NULL, NULL, NULL, NULL, 1, '2026-03-18 04:46:30', '2026-03-18 04:46:30'),
(7, 27, 'Test Name', '2025', 'Benebetau', 4, '1990', 6.00, 3.00, 1.00, NULL, NULL, NULL, NULL, NULL, 1, '2026-03-18 05:37:54', '2026-03-18 05:37:54'),
(100, 100, 'The Black Pearl', 'Black Pearl Class', 'East India Trading Co.', 3, '0000', 43.00, 12.00, 5.50, 'Tortuga Marina', 'TORTUGA-001', 'Pirates of the Caribbean Mutual', 'POC-1743-BLACKPEARL', NULL, 1, '2026-03-28 00:19:40', '2026-03-28 00:19:40'),
(101, 29, 'UK', 'San Remo ', 'Sunseeker ', 2, NULL, 53.00, NULL, NULL, 'Newport Beach ', NULL, NULL, NULL, NULL, 1, '2026-04-21 04:39:54', '2026-04-21 04:39:54'),
(102, 29, 'Cowboy  ', 'Scepter', 'Magic ', 2, NULL, 28.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1, '2026-04-21 04:40:37', '2026-04-21 04:40:37'),
(103, 107, 'Alacrity ', '50', 'Ocean Yacht', 5, '2004', 50.00, 17.00, 5.00, 'Arnold’s Yacht Basin', '1156898', NULL, NULL, NULL, 0, '2026-06-23 21:13:48', '2026-06-23 21:14:12'),
(104, 107, 'Alacrity ', '50 Super Sport', 'Ocean', 5, '2004', 50.00, 17.00, 1.10, 'Arnold’s Yacht Basin', '1156899', NULL, NULL, NULL, 0, '2026-06-23 21:17:49', '2026-06-23 21:19:33'),
(105, 107, 'Alacrity ', '50 SS', 'Ocean Yacht', 5, '2004', 15.00, 5.50, 1.50, 'Arnold’s Yacht Basin', '1156899', NULL, NULL, NULL, 1, '2026-06-23 21:31:04', '2026-06-23 21:31:04');

-- --------------------------------------------------------

--
-- Table structure for table `boat_types`
--

CREATE TABLE `boat_types` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `is_active` tinyint(1) DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `boat_types`
--

INSERT INTO `boat_types` (`id`, `name`, `slug`, `description`, `is_active`) VALUES
(1, 'Sailboat', 'sailboat', 'Sailing vessel powered primarily by wind', 1),
(2, 'Motorboat', 'motorboat', 'Boat powered by motor/engine', 1),
(3, 'Catamaran', 'catamaran', 'Multi-hulled watercraft with two parallel hulls', 1),
(4, 'Yacht', 'yacht', 'Recreational boat or ship', 1),
(5, 'Fishing Boat', 'fishing-boat', 'Boat used for catching fish', 1),
(6, 'Speedboat', 'speedboat', 'Fast motorboat designed for speed', 1);

-- --------------------------------------------------------

--
-- Table structure for table `bookings`
--

CREATE TABLE `bookings` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `slip_id` int(10) UNSIGNED DEFAULT NULL,
  `boat_id` int(10) UNSIGNED NOT NULL,
  `check_in_date` date NOT NULL,
  `check_out_date` date NOT NULL,
  `total_days` int(10) UNSIGNED NOT NULL,
  `price_per_day` decimal(10,2) NOT NULL,
  `subtotal` decimal(10,2) NOT NULL,
  `service_fee` decimal(10,2) NOT NULL,
  `discount_amount` decimal(10,2) DEFAULT '0.00',
  `total_amount` decimal(10,2) NOT NULL,
  `coupon_code` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('pending','confirmed','cancelled','completed','pending_approval') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `requires_approval` tinyint(1) DEFAULT '0' COMMENT 'Whether this booking needs host approval',
  `has_pending_conflict` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Overlaps another pending_approval request on same slip/dates',
  `approved_at` timestamp NULL DEFAULT NULL COMMENT 'When booking was approved by host',
  `approved_by` int(10) UNSIGNED DEFAULT NULL COMMENT 'Host user who approved',
  `stripe_payment_intent_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `saved_payment_method_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Stripe PM saved at checkout; charged on marina approval',
  `cancelled_at` timestamp NULL DEFAULT NULL,
  `cancellation_reason` text COLLATE utf8mb4_unicode_ci,
  `special_requests` text COLLATE utf8mb4_unicode_ci,
  `service_type` enum('slip','dry_stack','shipyard_maintenance') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'slip' COMMENT 'Type of marina service being booked',
  `pricing_model` varchar(32) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Snapshot at booking time',
  `boat_length_ft_at_booking` decimal(8,2) DEFAULT NULL,
  `rate_per_foot_usd` decimal(8,4) DEFAULT NULL,
  `tax_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `tax_rate` decimal(5,4) DEFAULT NULL,
  `pricing_revision_status` enum('none','pending_guest','accepted','declined') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'none' COMMENT 'Guest must approve revised total after dimension change',
  `previous_total_amount` decimal(10,2) DEFAULT NULL COMMENT 'Total before pending revision',
  `pricing_revision_note` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Host note explaining dimension/pricing change',
  `pricing_revision_snapshot` json DEFAULT NULL COMMENT 'Pricing + boat dims to restore if guest declines revision',
  `pre_checkout_completed` tinyint(1) DEFAULT '0',
  `pre_checkout_completed_at` timestamp NULL DEFAULT NULL,
  `booking_origin` enum('checkout','crm') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'checkout' COMMENT 'checkout = guest paid on DockNow; crm = host-created walk-in',
  `created_by_host_id` int(10) UNSIGNED DEFAULT NULL COMMENT 'Host who created a CRM booking',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `bookings`
--

INSERT INTO `bookings` (`id`, `user_id`, `marina_id`, `slip_id`, `boat_id`, `check_in_date`, `check_out_date`, `total_days`, `price_per_day`, `subtotal`, `service_fee`, `discount_amount`, `total_amount`, `coupon_code`, `status`, `requires_approval`, `approved_at`, `approved_by`, `stripe_payment_intent_id`, `cancelled_at`, `cancellation_reason`, `special_requests`, `service_type`, `pre_checkout_completed`, `pre_checkout_completed_at`, `created_at`, `updated_at`) VALUES
(14, 7, 10, 29, 2, '2026-02-15', '2026-02-18', 3, 185.00, 555.00, 55.50, 0.00, 610.50, NULL, 'confirmed', 0, NULL, NULL, 'pi_3T0c4eGnfvtfvDAr0jBo5RiJ', NULL, NULL, NULL, 'slip', 0, NULL, '2026-02-14 06:11:24', '2026-02-14 06:21:09'),
(15, 7, 10, 28, 2, '2026-02-22', '2026-02-25', 3, 185.00, 555.00, 55.50, 0.00, 610.50, NULL, 'pending', 0, NULL, NULL, 'pi_3T1YkiGnfvtfvDAr1O4Nld30', NULL, NULL, NULL, 'slip', 0, NULL, '2026-02-16 20:50:44', '2026-02-16 20:50:44'),
(16, 7, 10, 29, 2, '2026-02-24', '2026-02-28', 4, 185.00, 740.00, 74.00, 0.00, 814.00, NULL, 'pending', 0, NULL, NULL, 'pi_3T23buGnfvtfvDAr1VvC0WlB', NULL, NULL, NULL, 'slip', 0, NULL, '2026-02-18 05:47:43', '2026-02-18 05:47:43'),
(17, 7, 10, 27, 2, '2026-02-27', '2026-03-04', 5, 185.00, 925.00, 92.50, 0.00, 1017.50, NULL, 'pending', 0, NULL, NULL, 'pi_3T48cJGnfvtfvDAr1Y1BOPPC', NULL, NULL, NULL, 'slip', 0, NULL, '2026-02-23 23:32:43', '2026-02-23 23:32:43'),
(18, 7, 10, 28, 2, '2026-02-27', '2026-02-28', 1, 185.00, 185.00, 18.50, 0.00, 203.50, NULL, 'pending', 0, NULL, NULL, 'pi_3T5GatGnfvtfvDAr1KrtUVEw', NULL, NULL, NULL, 'slip', 0, NULL, '2026-02-27 02:15:55', '2026-02-27 02:15:55'),
(19, 7, 10, 27, 2, '2026-03-17', '2026-03-20', 3, 185.00, 555.00, 55.50, 0.00, 610.50, NULL, 'pending', 0, NULL, NULL, 'pi_3T5ajCGnfvtfvDAr0nAII4MH', NULL, NULL, NULL, 'slip', 0, NULL, '2026-02-27 23:45:50', '2026-02-27 23:45:50'),
(20, 7, 10, 28, 2, '2026-03-03', '2026-03-06', 3, 185.00, 555.00, 55.50, 0.00, 610.50, NULL, 'pending', 0, NULL, NULL, 'pi_3T5attGnfvtfvDAr0Jssgc46', NULL, NULL, NULL, 'slip', 0, NULL, '2026-02-27 23:56:53', '2026-02-27 23:56:53'),
(21, 7, 10, 29, 2, '2026-03-03', '2026-03-07', 4, 185.00, 740.00, 74.00, 0.00, 814.00, NULL, 'pending', 0, NULL, NULL, 'pi_3T5bkhGnfvtfvDAr1FIXE65O', NULL, NULL, NULL, 'slip', 0, NULL, '2026-02-28 00:51:27', '2026-02-28 00:51:27'),
(22, 7, 10, 27, 2, '2026-03-22', '2026-03-26', 4, 185.00, 740.00, 74.00, 0.00, 814.00, NULL, 'confirmed', 0, NULL, NULL, 'pi_3T5cUtGdyWn9Nlx00TpF89m3', NULL, NULL, NULL, 'slip', 0, NULL, '2026-02-28 01:39:11', '2026-02-28 01:39:13'),
(24, 7, 10, 30, 2, '2026-03-17', '2026-03-21', 4, 165.00, 660.00, 66.00, 0.00, 726.00, NULL, 'pending', 0, NULL, NULL, 'pi_3TA2NAGnfvtfvDAr0EFCMJJe', NULL, NULL, NULL, 'slip', 0, NULL, '2026-03-12 06:05:28', '2026-03-12 06:05:28'),
(25, 7, 10, 29, 2, '2026-03-22', '2026-03-31', 9, 165.00, 1485.00, 148.50, 0.00, 1633.50, NULL, 'pending', 0, NULL, NULL, 'pi_3TA2V6GnfvtfvDAr1ujDKlFD', NULL, NULL, NULL, 'slip', 0, NULL, '2026-03-12 06:13:40', '2026-03-12 06:13:40'),
(26, 7, 10, 29, 2, '2026-03-17', '2026-03-21', 4, 165.00, 660.00, 66.00, 0.00, 726.00, NULL, 'confirmed', 0, NULL, NULL, 'pi_3TA2aJGnfvtfvDAr1Vdjl7sZ', NULL, NULL, NULL, 'slip', 0, NULL, '2026-03-12 06:19:03', '2026-03-12 06:19:05'),
(27, 7, 14, NULL, 2, '2026-03-16', '2026-03-20', 4, 181.25, 725.00, 72.50, 0.00, 797.50, NULL, 'confirmed', 0, NULL, NULL, 'pi_3TAeoZGnfvtfvDAr0hxRChi9', NULL, NULL, NULL, 'dry_stack', 0, NULL, '2026-03-13 23:08:19', '2026-03-13 23:08:22'),
(28, 7, 10, 30, 2, '2026-03-24', '2026-03-27', 3, 165.00, 495.00, 49.50, 0.00, 544.50, NULL, 'confirmed', 0, NULL, NULL, 'pi_3TC7HhGnfvtfvDAr0HRS58PL', NULL, NULL, NULL, 'slip', 0, NULL, '2026-03-17 23:44:26', '2026-03-17 23:44:27'),
(29, 7, 10, 32, 2, '2026-03-24', '2026-03-27', 3, 165.00, 495.00, 49.50, 0.00, 544.50, NULL, 'confirmed', 0, NULL, NULL, 'pi_3TC87BGnfvtfvDAr0llj4Hcv', NULL, NULL, NULL, 'slip', 0, NULL, '2026-03-18 00:37:37', '2026-03-18 00:37:39'),
(31, 26, 10, 40, 6, '2026-03-18', '2026-03-21', 3, 165.00, 495.00, 49.50, 0.00, 544.50, NULL, 'confirmed', 0, NULL, NULL, 'pi_3TCC0UGnfvtfvDAr0ZLBvPhH', NULL, NULL, NULL, 'slip', 0, NULL, '2026-03-18 04:46:58', '2026-03-18 04:46:59'),
(32, 27, 10, 37, 7, '2026-03-23', '2026-03-28', 5, 165.00, 825.00, 82.50, 0.00, 907.50, NULL, 'confirmed', 0, NULL, NULL, 'pi_3TCCoRGnfvtfvDAr0ufoJjS9', NULL, NULL, NULL, 'slip', 0, NULL, '2026-03-18 05:38:35', '2026-03-18 05:38:37'),
(33, 100, 10, 27, 100, '2026-04-01', '2026-04-04', 3, 165.00, 495.00, 49.50, 0.00, 544.50, NULL, 'confirmed', 0, NULL, NULL, 'pi_3TG25tGnfvtfvDAr01vJEDbn', NULL, NULL, NULL, 'slip', 0, NULL, '2026-03-28 19:00:25', '2026-03-28 19:00:27'),
(34, 100, 12, 55, 100, '2026-04-23', '2026-04-30', 7, 420.00, 2940.00, 294.00, 0.00, 3234.00, NULL, 'confirmed', 0, NULL, NULL, 'pi_3TMed3GnfvtfvDAr1lHFKQRC', NULL, NULL, NULL, 'slip', 0, NULL, '2026-04-16 01:22:01', '2026-04-16 01:22:03'),
(35, 7, 10, 28, 2, '2026-06-03', '2026-06-10', 7, 165.00, 1155.00, 115.50, 0.00, 1270.50, NULL, 'confirmed', 0, NULL, NULL, 'pi_3TdivkGnfvtfvDAr04s7N2tA', NULL, NULL, 'Insurance input file: dummy.pdf | FMM input file: dummy.pdf', 'slip', 0, NULL, '2026-06-02 03:23:53', '2026-06-02 03:23:55'),
(36, 7, 10, 32, 2, '2026-06-16', '2026-06-24', 8, 165.00, 1320.00, 132.00, 0.00, 1452.00, NULL, 'confirmed', 0, NULL, NULL, 'pi_3TdvnFGnfvtfvDAr09mp5yA4', NULL, NULL, 'Insurance input file: dummy.pdf | FMM input file: dummy.pdf', 'slip', 0, NULL, '2026-06-02 17:07:57', '2026-06-02 17:07:59');

-- --------------------------------------------------------

--
-- Table structure for table `cancellation_requests`
--

CREATE TABLE `cancellation_requests` (
  `id` int(10) UNSIGNED NOT NULL,
  `booking_id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `status` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `reason` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `admin_notes` text COLLATE utf8mb4_unicode_ci,
  `refund_amount` decimal(10,2) DEFAULT NULL,
  `refund_percentage` decimal(5,2) DEFAULT NULL,
  `requested_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `responded_at` timestamp NULL DEFAULT NULL,
  `responded_by` int(10) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `content_pages`
--

CREATE TABLE `content_pages` (
  `id` int(10) UNSIGNED NOT NULL,
  `slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title_es` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content_en` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `content_es` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `content_pages`
--

INSERT INTO `content_pages` (`id`, `slug`, `title_en`, `title_es`, `content_en`, `content_es`, `updated_at`) VALUES
(1, 'terms-of-service', 'Terms of Service', 'Terms of Service', '<h1>Terms of Service</h1>\r\n<p><strong>Effective Date: March 25, 2026</strong></p>\r\n<p>Welcome to DockNow. These Terms of Service (\"Terms\") govern your access to and use of the DockNow website, mobile applications, and related services (collectively, the \"Platform\"). Please read these Terms carefully before using our Platform. By creating an account or using any part of DockNow, you agree to be legally bound by these Terms and all policies incorporated by reference, including our Privacy Policy.</p>\r\n<p>If you do not agree to these Terms, do not access or use the Platform.</p>\r\n\r\n<h2>1. About DockNow</h2>\r\n<p>DockNow, LLC, a California limited liability company, operates an online marketplace that enables registered marina operators, boatyards, yacht clubs, and private slip owners (\"Hosts\") to list their facilities, and registered boat owners and operators (\"Guests\") to discover and book those facilities. DockNow itself does not own, operate, manage, or control any marina, slip, anchorage, or mooring. DockNow is not a party to transactions between Hosts and Guests; it provides the technology and payment infrastructure to facilitate those transactions.</p>\r\n<p>When a Guest books a slip or marine service through DockNow, a direct contractual relationship is formed between the Guest and the Host. DockNow\'s role is limited to facilitating that connection and processing payments on behalf of the parties.</p>\r\n\r\n<h2>2. Eligibility and Account Registration</h2>\r\n<h3>2.1 Eligibility</h3>\r\n<p>You must be at least 18 years of age and capable of entering into legally binding contracts to use the Platform. By using DockNow, you represent and warrant that you meet these requirements. The Platform is not intended for use by minors, and we do not knowingly allow minors to register accounts.</p>\r\n<h3>2.2 Account Creation</h3>\r\n<p>To access most features of DockNow, you must create an account. When you register, you agree to:</p>\r\n<ul>\r\n  <li>Provide accurate, current, complete, and non-misleading registration information, including your full legal name, valid email address, and phone number</li>\r\n  <li>Maintain and promptly update your account information to keep it accurate and complete at all times</li>\r\n  <li>Select a strong, unique password and keep it secure and confidential</li>\r\n  <li>Not share your account credentials with any third party or allow others to access your account</li>\r\n  <li>Notify DockNow immediately at support@docknow.com if you suspect unauthorized access to your account</li>\r\n  <li>Accept full responsibility for all activity occurring under your account, whether or not authorized by you</li>\r\n</ul>\r\n<h3>2.3 Account Verification</h3>\r\n<p>DockNow may, at its discretion, require you to verify your identity, vessel registration, insurance status, or other information as a condition of continued access to the Platform. Failure to complete verification when requested may result in suspension or termination of your account.</p>\r\n<h3>2.4 One Account Per Person</h3>\r\n<p>Each individual or legal entity may maintain only one active account on DockNow unless explicitly authorized by DockNow in writing. Creating duplicate or fraudulent accounts is prohibited and will result in immediate termination of all associated accounts.</p>\r\n\r\n<h2>3. The DockNow Platform</h2>\r\n<h3>3.1 Listings</h3>\r\n<p>Hosts may create listings for available slips, anchorages, moorings, dry storage, and other marine services. Each listing must include accurate descriptions of the facilities, applicable dates of availability, pricing, vessel size limitations, amenities, rules, and any other information material to a Guest\'s decision to book. DockNow reserves the right to remove or modify any listing that violates these Terms or our content standards, without prior notice.</p>\r\n<h3>3.2 Bookings</h3>\r\n<p>When a Guest submits a booking request, the Host may accept or decline the request. A confirmed booking constitutes a binding agreement between the Guest and Host, subject to these Terms and the Host\'s listing policies. DockNow will send booking confirmation details to both parties upon confirmation.</p>\r\n<h3>3.3 Search and Discovery</h3>\r\n<p>Search results on DockNow are ranked based on a variety of factors including availability, pricing, ratings, listing completeness, Guest preferences, and other relevance signals. DockNow does not guarantee that any particular listing will appear in search results or be available when you search.</p>\r\n<h3>3.4 Reviews</h3>\r\n<p>After a completed stay, both Guests and Hosts may leave reviews and ratings. Reviews must be honest, accurate, and based on genuine first-hand experience. DockNow may remove reviews that violate our content policies, including reviews that are defamatory, fraudulent, or submitted by someone other than the actual Guest or Host. DockNow does not endorse any review content and is not responsible for inaccuracies in user-submitted reviews.</p>\r\n\r\n<h2>4. Host Terms</h2>\r\n<h3>4.1 Host Eligibility and Onboarding</h3>\r\n<p>To become a Host, you must complete DockNow\'s registration and onboarding process, which may include providing proof of ownership or authorization to offer the listed facilities, facility permits or licenses, and valid contact and banking information for payouts. DockNow reserves the right to accept or reject any Host application at its sole discretion.</p>\r\n<h3>4.2 Listing Accuracy</h3>\r\n<p>Hosts are solely responsible for ensuring their listings are accurate, complete, and not misleading. This includes accurately describing the dimensions of available slips, depth and draft limitations, available amenities, facility rules, check-in and check-out procedures, and any hazards or restrictions Guests should be aware of. Hosts who provide inaccurate listing information may be suspended or removed from the Platform.</p>\r\n<h3>4.3 Honoring Bookings</h3>\r\n<p>Once a booking is confirmed, Hosts are obligated to honor that booking unless extenuating circumstances apply (see Section 6.4). Hosts who frequently cancel confirmed bookings, fail to provide the agreed-upon accommodations, or otherwise fail to meet Guest expectations may have their listings removed or accounts suspended. DockNow may charge Hosts a cancellation fee for Host-initiated cancellations after confirmation.</p>\r\n<h3>4.4 Compliance with Laws</h3>\r\n<p>Hosts are solely responsible for ensuring that their listings and operations comply with all applicable federal, state, local, and maritime laws and regulations, including zoning ordinances, environmental regulations, Coast Guard requirements, and any applicable permits or licenses. DockNow does not verify regulatory compliance and is not responsible for any violations by Hosts.</p>\r\n<h3>4.5 Host Insurance</h3>\r\n<p>DockNow strongly recommends that all Hosts maintain appropriate marina or marine liability insurance. DockNow does not provide liability coverage for Hosts. Hosts are responsible for any loss, damage, or injury occurring at their facilities that is attributable to Host negligence or failure to maintain safe conditions.</p>\r\n<h3>4.6 Payout Schedule</h3>\r\n<p>DockNow will release Host payouts according to the payout schedule described in your Host dashboard, typically within 3–5 business days after Guest check-in, less the applicable DockNow host service fee. Payouts are made via ACH bank transfer or other methods made available in your region. Failure to provide accurate banking details may delay your payout.</p>\r\n\r\n<h2>5. Guest Terms</h2>\r\n<h3>5.1 Vessel Information</h3>\r\n<p>Guests are required to provide accurate and complete vessel information prior to or at the time of booking, including but not limited to vessel type, overall length, beam, draft, and power source. It is the Guest\'s sole responsibility to ensure their vessel complies with the slip dimensions, depth restrictions, and facility rules described in the Host\'s listing. DockNow is not liable for any damage, stranding, or loss resulting from a vessel\'s incompatibility with a booked facility.</p>\r\n<h3>5.2 Vessel Insurance</h3>\r\n<p>Many marina and slip Hosts require Guests to maintain valid marine liability insurance as a condition of docking. Guests are responsible for confirming and complying with any insurance requirements stated in the Host\'s listing. DockNow does not verify Guest insurance and is not responsible for any claims, losses, or liabilities arising from a Guest\'s lack of adequate insurance coverage.</p>\r\n<h3>5.3 Rules of the Facility</h3>\r\n<p>Guests must comply with all rules and policies established by the Host for their facility, including check-in and check-out times, speed limits within the marina, noise restrictions, waste disposal rules, and all applicable local maritime regulations. Violations of facility rules may result in the Guest being asked to vacate without refund and may result in account suspension on DockNow.</p>\r\n<h3>5.4 Care of the Facility</h3>\r\n<p>Guests are responsible for leaving the slip, dock, and any associated facilities in the same condition as found upon arrival, normal wear and tear excepted. Guests are liable for any damage to the slip, dock, neighboring vessels, or marina infrastructure caused by the Guest, the Guest\'s vessel, or the Guest\'s invitees. DockNow may charge the Guest\'s payment method on file for documented damages reported by the Host within 72 hours after Guest check-out.</p>\r\n<h3>5.5 Safety</h3>\r\n<p>Guests are responsible for the safe operation of their vessel at all times. This includes compliance with all applicable navigation rules, maritime regulations, USCG requirements, and applicable state and local boating laws. DockNow expressly disclaims any responsibility for Guest safety on the water or at marina facilities.</p>\r\n\r\n<h2>6. Cancellations, Refunds, and Extenuating Circumstances</h2>\r\n<h3>6.1 Cancellation by Guest</h3>\r\n<p>Each Host sets their own cancellation policy, which is clearly disclosed on their listing before you book. DockNow supports the following standard cancellation tiers:</p>\r\n<ul>\r\n  <li><strong>Flexible:</strong> Full refund if cancelled at least 24 hours before check-in; 50% refund if cancelled within 24 hours of check-in</li>\r\n  <li><strong>Moderate:</strong> Full refund if cancelled at least 5 days before check-in; 50% refund if cancelled 1–5 days before check-in; no refund for same-day cancellations</li>\r\n  <li><strong>Strict:</strong> 50% refund if cancelled at least 7 days before check-in; no refund within 7 days of check-in</li>\r\n  <li><strong>Non-Refundable:</strong> No refund after booking confirmation under any circumstances</li>\r\n</ul>\r\n<p>DockNow\'s service fee is non-refundable unless the cancellation is due to a Host cancellation or a verified extenuating circumstance.</p>\r\n<h3>6.2 Cancellation by Host</h3>\r\n<p>If a Host cancels a confirmed reservation, the Guest will receive a full refund including DockNow\'s service fee. DockNow may also, at its discretion, assist the Guest in finding comparable alternative accommodations. Hosts who cancel confirmed reservations may be subject to penalties including financial charges, suspension of listing visibility, or account termination depending on frequency and circumstances.</p>\r\n<h3>6.3 No-Show Policy</h3>\r\n<p>If a Guest fails to check in on the confirmed arrival date and does not contact the Host or DockNow, the reservation will be treated as a no-show. No-shows are not eligible for a refund, regardless of cancellation policy. The Host retains the full booking payment.</p>\r\n<h3>6.4 Extenuating Circumstances</h3>\r\n<p>DockNow may at its discretion provide refunds or waive cancellation penalties in cases of verified extenuating circumstances, including but not limited to declared natural disasters affecting the booking location, government-mandated port or marina closures, documented serious illness or death of the Guest or an immediate family member, or other situations deemed extraordinary by DockNow. Extenuating circumstance claims must be submitted to DockNow within 24 hours of the event and supported by appropriate documentation. DockNow\'s decision on extenuating circumstances claims is final.</p>\r\n<h3>6.5 Early Departure</h3>\r\n<p>If a Guest departs earlier than the confirmed check-out date, no refund will be provided for the unused nights unless the early departure is due to a verified failure of the Host to provide the booked accommodations or a safety hazard at the facility. Early departure refund requests must be submitted to DockNow within 24 hours of departure.</p>\r\n\r\n<h2>7. Payments and Fees</h2>\r\n<h3>7.1 Payment Processing</h3>\r\n<p>All payments on DockNow are processed through Stripe, a third-party payment processor. By making a booking, you authorize DockNow and Stripe to charge your payment method for the full booking amount at the time of booking confirmation. Your payment information is stored securely by Stripe; DockNow does not store full credit or debit card numbers.</p>\r\n<h3>7.2 Booking Total</h3>\r\n<p>The total booking charge includes:</p>\r\n<ul>\r\n  <li>The slip or facility rate for the booked period (nightly, weekly, or monthly as applicable)</li>\r\n  <li>Any additional fees disclosed on the listing (cleaning fees, utility fees, fuel surcharges, etc.)</li>\r\n  <li>Applicable state and local taxes, harbor fees, or government-mandated charges</li>\r\n  <li>DockNow Guest service fee (a percentage of the subtotal, displayed before you confirm your booking)</li>\r\n</ul>\r\n<h3>7.3 Host Service Fee</h3>\r\n<p>DockNow charges Hosts a service fee as a percentage of each booking subtotal. The current fee schedule is disclosed in your Host dashboard. This fee is deducted automatically from each payout.</p>\r\n<h3>7.4 Currency and Taxes</h3>\r\n<p>All transactions on DockNow are processed in US Dollars unless otherwise stated. You are responsible for any taxes, duties, or levies applicable under the laws of your jurisdiction. DockNow may collect and remit certain taxes on behalf of Hosts where required by law.</p>\r\n<h3>7.5 Disputes and Chargebacks</h3>\r\n<p>If you believe a charge was made in error, contact DockNow support at support@docknow.com before initiating a chargeback with your bank or card issuer. Unauthorized chargebacks may result in account suspension and referral to collections. DockNow will make every effort to resolve legitimate billing disputes promptly and fairly.</p>\r\n\r\n<h2>8. Prohibited Conduct</h2>\r\n<p>You agree not to use DockNow to engage in any of the following:</p>\r\n<ul>\r\n  <li>Circumventing or attempting to circumvent DockNow\'s payment system by arranging payments directly with Hosts or Guests for bookings that originate on the Platform</li>\r\n  <li>Creating false, misleading, or duplicate listings, accounts, or reviews</li>\r\n  <li>Harvesting, scraping, or collecting personal data about other users without their consent</li>\r\n  <li>Using DockNow to facilitate any illegal activity, including drug trafficking, smuggling, or sanctions violations</li>\r\n  <li>Harassing, threatening, defaming, or discriminating against any other user on the basis of race, color, religion, national origin, gender, sexual orientation, disability, or any other protected characteristic</li>\r\n  <li>Uploading or transmitting malware, viruses, or any software designed to damage or interfere with the Platform</li>\r\n  <li>Using automated tools, bots, or scripts to access, scrape, or interact with the Platform without authorization</li>\r\n  <li>Engaging in any activity that, in DockNow\'s reasonable judgment, could harm DockNow, its users, or the marine community</li>\r\n  <li>Attempting to gain unauthorized access to any portion of the Platform or any other systems connected to it</li>\r\n</ul>\r\n<p>Violations of this section may result in immediate account termination, recovery of damages, and referral to law enforcement where appropriate.</p>\r\n\r\n<h2>9. Intellectual Property</h2>\r\n<h3>9.1 DockNow Content</h3>\r\n<p>All content on the DockNow Platform — including but not limited to the DockNow name, logo, trademarks, trade dress, website design, software, code, text, photographs, graphics, videos, and data compilations — is owned by or licensed to DockNow and protected by applicable intellectual property laws. No license or right is granted to you to reproduce, distribute, publicly display, or create derivative works of DockNow\'s content without our prior written consent.</p>\r\n<h3>9.2 User Content</h3>\r\n<p>By submitting content to DockNow (including listing photos, descriptions, reviews, and messages), you grant DockNow a worldwide, royalty-free, sublicensable, transferable license to use, host, store, reproduce, modify, create derivative works from, publicly display, and distribute your content in connection with operating and improving the Platform. You represent and warrant that you own or have the right to grant this license, and that your content does not infringe any third-party rights.</p>\r\n<h3>9.3 Feedback</h3>\r\n<p>If you provide DockNow with suggestions, feedback, or ideas for improving the Platform, you grant DockNow the right to use that feedback without restriction or compensation to you.</p>\r\n\r\n<h2>10. Privacy</h2>\r\n<p>Your privacy is important to us. Our Privacy Policy, available at docknow.com/privacy, describes in detail how we collect, use, share, and protect your personal information. By using DockNow, you consent to our data practices as described in the Privacy Policy, which is incorporated into these Terms by reference.</p>\r\n\r\n<h2>11. Third-Party Services</h2>\r\n<p>DockNow may integrate with or link to third-party services, including Stripe for payments, mapping providers, weather services, and identity verification services. Your use of those services is subject to their own terms and privacy policies. DockNow is not responsible for the content, accuracy, or practices of any third-party service.</p>\r\n\r\n<h2>12. Disclaimers</h2>\r\n<p>THE DOCKNOW PLATFORM IS PROVIDED ON AN \"AS IS\" AND \"AS AVAILABLE\" BASIS WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, TITLE, AND NON-INFRINGEMENT. DOCKNOW DOES NOT WARRANT THAT THE PLATFORM WILL BE UNINTERRUPTED, ERROR-FREE, OR FREE OF VIRUSES OR OTHER HARMFUL COMPONENTS. DOCKNOW DOES NOT ENDORSE OR MAKE ANY WARRANTIES REGARDING THE QUALITY, SAFETY, SUITABILITY, OR ACCURACY OF ANY LISTING, HOST, GUEST, OR MARINE FACILITY LISTED ON THE PLATFORM.</p>\r\n<p>YOUR USE OF THE PLATFORM AND ANY MARINA FACILITY BOOKED THROUGH THE PLATFORM IS ENTIRELY AT YOUR OWN RISK.</p>\r\n\r\n<h2>13. Limitation of Liability</h2>\r\n<p>TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, DOCKNOW AND ITS OFFICERS, DIRECTORS, EMPLOYEES, AGENTS, AND LICENSORS SHALL NOT BE LIABLE FOR:</p>\r\n<ul>\r\n  <li>ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING OUT OF OR RELATED TO YOUR USE OF THE PLATFORM</li>\r\n  <li>DAMAGE TO OR LOSS OF YOUR VESSEL, EQUIPMENT, CARGO, OR PERSONAL PROPERTY</li>\r\n  <li>PERSONAL INJURY OR DEATH OCCURRING AT A MARINA FACILITY OR ON THE WATER</li>\r\n  <li>WEATHER-RELATED EVENTS, ACTS OF GOD, OR OTHER FORCE MAJEURE EVENTS</li>\r\n  <li>THE ACTS OR OMISSIONS OF ANY HOST, GUEST, OR OTHER THIRD PARTY</li>\r\n  <li>LOSS OF REVENUE, PROFITS, GOODWILL, DATA, OR BUSINESS OPPORTUNITIES</li>\r\n</ul>\r\n<p>IN ALL CASES, DOCKNOW\'S TOTAL AGGREGATE LIABILITY TO YOU FOR ANY CLAIM ARISING OUT OF OR RELATED TO THESE TERMS OR YOUR USE OF THE PLATFORM SHALL NOT EXCEED THE GREATER OF (A) THE TOTAL FEES PAID BY YOU TO DOCKNOW IN THE 12 MONTHS PRECEDING THE CLAIM, OR (B) ONE HUNDRED DOLLARS ($100).</p>\r\n<p>SOME JURISDICTIONS DO NOT ALLOW EXCLUSION OR LIMITATION OF CERTAIN DAMAGES. IN THOSE JURISDICTIONS, DOCKNOW\'S LIABILITY IS LIMITED TO THE MAXIMUM EXTENT PERMITTED BY LAW.</p>\r\n\r\n<h2>14. Indemnification</h2>\r\n<p>You agree to defend, indemnify, and hold harmless DockNow, its parent company, subsidiaries, affiliates, officers, directors, employees, agents, and licensors from and against any and all claims, damages, losses, costs, liabilities, and expenses (including reasonable attorneys\' fees) arising out of or related to: (a) your use of the Platform; (b) your breach of these Terms; (c) any content you submit to the Platform; (d) your interaction with any Host, Guest, or other user; (e) any damage to persons or property at a facility you listed or visited; or (f) your violation of any applicable law or regulation.</p>\r\n\r\n<h2>15. Dispute Resolution and Arbitration</h2>\r\n<h3>15.1 Informal Resolution</h3>\r\n<p>Before filing any formal legal action, you agree to first contact DockNow at legal@docknow.com and provide a written description of the dispute, the relief sought, and your contact information. DockNow will attempt to resolve the dispute informally within 30 days of receiving your notice. If the dispute is not resolved within that period, either party may proceed with formal dispute resolution.</p>\r\n<h3>15.2 Binding Arbitration</h3>\r\n<p>If informal resolution fails, any dispute, claim, or controversy arising out of or relating to these Terms or the use of DockNow (including disputes about the arbitrability of a claim) shall be resolved by binding individual arbitration administered by the American Arbitration Association (\"AAA\") under its Consumer Arbitration Rules, except as otherwise provided herein. Judgment on the arbitration award may be entered in any court of competent jurisdiction.</p>\r\n<h3>15.3 Class Action Waiver</h3>\r\n<p>YOU AND DOCKNOW EACH WAIVE THE RIGHT TO PARTICIPATE IN A CLASS ACTION LAWSUIT OR CLASS-WIDE ARBITRATION. All disputes must be brought on an individual basis only. This waiver is a material and essential term of these Terms.</p>\r\n<h3>15.4 Exceptions</h3>\r\n<p>Either party may seek emergency injunctive or other equitable relief from a court of competent jurisdiction to prevent irreparable harm pending arbitration. Nothing in this section prevents either party from filing complaints with regulatory authorities.</p>\r\n<h3>15.5 Opt-Out</h3>\r\n<p>You may opt out of the arbitration agreement by notifying DockNow at legal@docknow.com within 30 days of first accepting these Terms. Your opt-out notice must state your name, account email, and that you are opting out of arbitration. If you opt out, disputes will be resolved in accordance with Section 16.</p>\r\n\r\n<h2>16. Governing Law and Jurisdiction</h2>\r\n<p>These Terms shall be governed by and construed in accordance with the laws of the State of California, United States, without regard to its conflict-of-law provisions. Except for disputes subject to arbitration under Section 15, you consent to the exclusive jurisdiction of the state and federal courts located in Orange County, California for any legal action arising out of these Terms or your use of DockNow.</p>\r\n\r\n<h2>17. Account Suspension and Termination</h2>\r\n<p>DockNow reserves the right to suspend, limit, or permanently terminate your account at any time, with or without notice, for violations of these Terms, conduct that harms users or the Platform community, fraudulent activity, or any other reason DockNow deems sufficient. If your account is terminated, any confirmed future bookings may be cancelled, and DockNow will use reasonable efforts to notify any affected parties. You may also delete your own account at any time through your account settings. Termination does not relieve you of any obligations incurred prior to the date of termination.</p>\r\n\r\n<h2>18. Modifications to the Terms</h2>\r\n<p>DockNow may revise these Terms at any time. If we make material changes, we will notify you by email and/or by posting a notice on the Platform at least 30 days before the changes take effect. Your continued use of the Platform after the effective date constitutes your acceptance of the revised Terms. If you do not accept the revised Terms, you must stop using the Platform and delete your account.</p>\r\n\r\n<h2>19. Miscellaneous</h2>\r\n<ul>\r\n  <li><strong>Entire Agreement:</strong> These Terms, together with the Privacy Policy and any other policies incorporated by reference, constitute the entire agreement between you and DockNow and supersede all prior agreements and understandings.</li>\r\n  <li><strong>Severability:</strong> If any provision of these Terms is found to be unenforceable, the remaining provisions will remain in full force and effect.</li>\r\n  <li><strong>No Waiver:</strong> DockNow\'s failure to enforce any right or provision of these Terms will not be deemed a waiver of that right or provision.</li>\r\n  <li><strong>Assignment:</strong> You may not assign your rights under these Terms without DockNow\'s prior written consent. DockNow may freely assign its rights and obligations under these Terms.</li>\r\n  <li><strong>Force Majeure:</strong> DockNow will not be liable for any failure or delay in performance due to circumstances beyond its reasonable control, including natural disasters, government actions, cyberattacks, pandemics, or internet failures.</li>\r\n</ul>\r\n\r\n<h2>20. Contact Information</h2>\r\n<p>If you have questions, concerns, or notices regarding these Terms, please contact:</p>\r\n<p><strong>DockNow Legal</strong><br>Email: legal@docknow.com<br>Support: support@docknow.com<br>Website: www.docknow.com</p>\n\n<h2>Mexico FMM Concierge</h2>\n<p>DockNow may offer tools that help Guests collect information and pre-fill the official Mexican Forma Migratoria Múltiple (FMM) for maritime arrivals. By using these tools, you attest that the information you provide is accurate and authorize DockNow to generate completed FMM documents for your personal presentation to immigration authorities and marina operators.</p>\n<p>DockNow is not an immigration authority, attorney, or agent of INM. Pre-filled forms do not guarantee entry, stay authorization, or fee compliance. Guests remain solely responsible for compliance with Mexican immigration law, fees (including Banjercito), and presentation of documents at the port of entry.</p>', '<h1>Terms of Service</h1>\r\n<p><strong>Effective Date: March 25, 2026</strong></p>\r\n<p>Welcome to DockNow. These Terms of Service (\"Terms\") govern your access to and use of the DockNow website, mobile applications, and related services (collectively, the \"Platform\"). Please read these Terms carefully before using our Platform. By creating an account or using any part of DockNow, you agree to be legally bound by these Terms and all policies incorporated by reference, including our Privacy Policy.</p>\r\n<p>If you do not agree to these Terms, do not access or use the Platform.</p>\r\n\r\n<h2>1. About DockNow</h2>\r\n<p>DockNow, LLC, a California limited liability company, operates an online marketplace that enables registered marina operators, boatyards, yacht clubs, and private slip owners (\"Hosts\") to list their facilities, and registered boat owners and operators (\"Guests\") to discover and book those facilities. DockNow itself does not own, operate, manage, or control any marina, slip, anchorage, or mooring. DockNow is not a party to transactions between Hosts and Guests; it provides the technology and payment infrastructure to facilitate those transactions.</p>\r\n<p>When a Guest books a slip or marine service through DockNow, a direct contractual relationship is formed between the Guest and the Host. DockNow\'s role is limited to facilitating that connection and processing payments on behalf of the parties.</p>\r\n\r\n<h2>2. Eligibility and Account Registration</h2>\r\n<h3>2.1 Eligibility</h3>\r\n<p>You must be at least 18 years of age and capable of entering into legally binding contracts to use the Platform. By using DockNow, you represent and warrant that you meet these requirements. The Platform is not intended for use by minors, and we do not knowingly allow minors to register accounts.</p>\r\n<h3>2.2 Account Creation</h3>\r\n<p>To access most features of DockNow, you must create an account. When you register, you agree to:</p>\r\n<ul>\r\n  <li>Provide accurate, current, complete, and non-misleading registration information, including your full legal name, valid email address, and phone number</li>\r\n  <li>Maintain and promptly update your account information to keep it accurate and complete at all times</li>\r\n  <li>Select a strong, unique password and keep it secure and confidential</li>\r\n  <li>Not share your account credentials with any third party or allow others to access your account</li>\r\n  <li>Notify DockNow immediately at support@docknow.com if you suspect unauthorized access to your account</li>\r\n  <li>Accept full responsibility for all activity occurring under your account, whether or not authorized by you</li>\r\n</ul>\r\n<h3>2.3 Account Verification</h3>\r\n<p>DockNow may, at its discretion, require you to verify your identity, vessel registration, insurance status, or other information as a condition of continued access to the Platform. Failure to complete verification when requested may result in suspension or termination of your account.</p>\r\n\r\n<h2>3. The DockNow Platform</h2>\r\n<h3>3.1 Listings</h3>\r\n<p>Hosts may create listings for available slips, anchorages, moorings, dry storage, and other marine services. Each listing must include accurate descriptions of the facilities, applicable dates of availability, pricing, vessel size limitations, amenities, rules, and any other information material to a Guest\'s decision to book.</p>\r\n<h3>3.2 Bookings</h3>\r\n<p>When a Guest submits a booking request, the Host may accept or decline the request. A confirmed booking constitutes a binding agreement between the Guest and Host, subject to these Terms and the Host\'s listing policies.</p>\r\n<h3>3.3 Reviews</h3>\r\n<p>After a completed stay, both Guests and Hosts may leave reviews and ratings. Reviews must be honest and based on genuine first-hand experience. DockNow may remove reviews that violate our content policies.</p>\r\n\r\n<h2>4. Host Terms</h2>\r\n<h3>4.1 Listing Accuracy</h3>\r\n<p>Hosts are solely responsible for ensuring their listings are accurate, complete, and not misleading, including dimensions of available slips, depth and draft limitations, amenities, facility rules, and check-in and check-out procedures.</p>\r\n<h3>4.2 Honoring Bookings</h3>\r\n<p>Once a booking is confirmed, Hosts are obligated to honor that booking. Hosts who frequently cancel confirmed bookings may have their listings removed or accounts suspended.</p>\r\n<h3>4.3 Compliance with Laws</h3>\r\n<p>Hosts are solely responsible for ensuring compliance with all applicable federal, state, local, and maritime laws including permits and environmental regulations. DockNow is not responsible for any violations by Hosts.</p>\r\n\r\n<h2>5. Guest Terms</h2>\r\n<h3>5.1 Vessel Information</h3>\r\n<p>Guests are required to provide accurate vessel information including type, overall length, beam, draft, and power source. It is the Guest\'s sole responsibility to ensure their vessel complies with the slip dimensions and facility rules described in the listing.</p>\r\n<h3>5.2 Rules of the Facility</h3>\r\n<p>Guests must comply with all rules established by the Host, including check-in and check-out times, speed limits, noise restrictions, and waste disposal rules.</p>\r\n<h3>5.3 Care of the Facility</h3>\r\n<p>Guests are responsible for any damage to the slip, dock, or marina infrastructure caused by the Guest or their vessel. DockNow may charge the Guest\'s payment method for documented damages reported by the Host within 72 hours of check-out.</p>\r\n\r\n<h2>6. Cancellations and Refunds</h2>\r\n<p>Each Host sets their own cancellation policy, which is disclosed on their listing. Standard tiers include Flexible, Moderate, Strict, and Non-Refundable. If a Host cancels a confirmed reservation, the Guest receives a full refund. No-shows are not eligible for refunds. DockNow\'s service fee is non-refundable except where stated otherwise.</p>\r\n\r\n<h2>7. Payments and Fees</h2>\r\n<p>All payments are processed by Stripe. The booking total includes the facility rate, applicable taxes and fees, and the DockNow Guest service fee. Host payouts are released 3–5 business days after Guest check-in, less the Host service fee.</p>\r\n\r\n<h2>8. Prohibited Conduct</h2>\r\n<p>You may not circumvent DockNow\'s payment system, create false listings or accounts, harvest user data, use the Platform for illegal activity, harass or discriminate against other users, or use automated tools to access the Platform without authorization.</p>\r\n\r\n<h2>9. Intellectual Property</h2>\r\n<p>All DockNow content and trademarks are owned by or licensed to DockNow. By submitting content to the Platform, you grant DockNow a worldwide license to use, host, and display that content in connection with the Platform.</p>\r\n\r\n<h2>10. Disclaimers and Limitation of Liability</h2>\r\n<p>THE PLATFORM IS PROVIDED \"AS IS.\" DOCKNOW IS NOT LIABLE FOR VESSEL DAMAGE, PERSONAL INJURY, WEATHER EVENTS, HOST OR GUEST CONDUCT, OR ANY INDIRECT OR CONSEQUENTIAL DAMAGES. DOCKNOW\'S TOTAL LIABILITY SHALL NOT EXCEED THE FEES YOU PAID IN THE PRECEDING 12 MONTHS OR $100, WHICHEVER IS GREATER.</p>\r\n\r\n<h2>11. Dispute Resolution</h2>\r\n<p>Disputes are resolved by binding individual arbitration under AAA Consumer Rules. Class action lawsuits are waived. You may opt out of arbitration within 30 days of first accepting these Terms by emailing legal@docknow.com.</p>\r\n\r\n<h2>12. Governing Law</h2>\r\n<p>These Terms are governed by California law. Courts in Orange County, California have exclusive jurisdiction for matters not subject to arbitration.</p>\r\n\r\n<h2>13. Contact</h2>\r\n<p><strong>DockNow Legal</strong><br>Email: legal@docknow.com<br>Support: support@docknow.com</p>', '2026-07-15 00:14:55');
INSERT INTO `content_pages` (`id`, `slug`, `title_en`, `title_es`, `content_en`, `content_es`, `updated_at`) VALUES
(2, 'privacy-policy', 'Privacy Policy', 'Privacy Policy', '<h1>Privacy Policy</h1>\r\n<p><strong>Effective Date: March 25, 2026</strong></p>\r\n<p>DockNow, LLC, a California limited liability company (\"DockNow\", \"we\", \"us\", or \"our\") is committed to protecting your privacy and being transparent about how we handle your personal information. This Privacy Policy describes the data we collect, why we collect it, how we use and share it, and the choices you have regarding your information when you use the DockNow website, mobile applications, and related services (collectively, the \"Platform\").</p>\r\n<p>By using DockNow, you agree to the collection and use of information in accordance with this Privacy Policy. Please read this document carefully.</p>\r\n\r\n<h2>1. Information We Collect</h2>\r\n<p>We collect information in three primary ways: information you give us directly, information generated automatically when you use our Platform, and information we obtain from third parties.</p>\r\n<h3>1.1 Information You Provide Directly</h3>\r\n<ul>\r\n  <li><strong>Account Registration:</strong> When you create a DockNow account, we collect your full legal name, email address, phone number, and a hashed version of your chosen password.</li>\r\n  <li><strong>Profile Information:</strong> You may choose to add a profile photo, a short bio, your home port, communication preferences, and other optional profile details.</li>\r\n  <li><strong>Vessel Information:</strong> To make or receive bookings, you may provide details about your vessel including name, type, make and model, year, overall length, beam, draft, registration number, state of registration, homeport, insurance provider, and policy number.</li>\r\n  <li><strong>Identity Verification:</strong> In some cases we may request a government-issued photo ID, captain\'s license, or other documentation for identity or credential verification purposes.</li>\r\n  <li><strong>Listings:</strong> Hosts provide facility descriptions, photographs, slip dimensions, amenity details, pricing, availability calendars, and facility rules when creating listings.</li>\r\n  <li><strong>Booking and Transaction Data:</strong> When you make or receive a booking, we collect reservation details including dates, vessel information, special requests, and related communications.</li>\r\n  <li><strong>Payment Information:</strong> Billing address and payment method details are submitted through our payment processor, Stripe. DockNow does not store full payment card numbers; Stripe handles all card data subject to their own privacy policy and PCI-DSS compliance program.</li>\r\n  <li><strong>Communications:</strong> When you message other users through the DockNow messaging system, contact our support team, or respond to surveys, we collect and store the content of those communications.</li>\r\n  <li><strong>Reviews and Ratings:</strong> After a completed booking, you may submit written reviews and star ratings about a Host, Guest, or facility. These are associated with your account and displayed publicly on the Platform.</li>\r\n  <li><strong>Preferences and Settings:</strong> Search filters, saved marinas, notification preferences, and other settings you configure within the Platform.</li>\r\n</ul>\r\n<h3>1.2 Information Collected Automatically</h3>\r\n<ul>\r\n  <li><strong>Log Data:</strong> Each time you access the Platform, our servers automatically record your IP address, browser type and version, operating system, referring URL, pages viewed, features used, search queries, and timestamps of interactions.</li>\r\n  <li><strong>Device Information:</strong> We collect device identifiers (such as advertising IDs on mobile), device model, screen resolution, and network connection type from devices used to access the Platform.</li>\r\n  <li><strong>Location Data:</strong> With your permission, we may collect precise GPS-based location from your mobile device to show nearby marinas, enable map features, or improve search relevance. If precise location is not granted, we derive approximate location from your IP address.</li>\r\n  <li><strong>Usage Analytics:</strong> We use analytics tools to understand how users navigate the Platform, which features are most used, where users encounter friction, and how changes to the Platform affect behavior.</li>\r\n  <li><strong>Cookies and Similar Technologies:</strong> Please see Section 6 for full details on our use of cookies, pixels, and similar tracking technologies.</li>\r\n</ul>\r\n<h3>1.3 Information from Third Parties</h3>\r\n<ul>\r\n  <li><strong>Social Login:</strong> If you choose to register or sign in using a third-party account (such as Google or Apple), we receive your name and email address from that provider as permitted by your privacy settings with them.</li>\r\n  <li><strong>Payment Processors:</strong> Stripe provides us with transaction confirmation, payout status, and fraud signals related to payments processed on the Platform.</li>\r\n  <li><strong>Identity Verification Services:</strong> We may work with third-party identity verification providers that return a verified or unverified status along with a confidence score.</li>\r\n  <li><strong>Background Check Partners:</strong> For certain Host or commercial operator accounts, we may receive summary results from background check providers.</li>\r\n  <li><strong>Marina Data Partners:</strong> We may supplement our listing database with publicly available data about marinas, harbors, and anchorages from maritime data providers.</li>\r\n</ul>\r\n\r\n<h2>2. How We Use Your Information</h2>\r\n<p>We use the information we collect for the following purposes:</p>\r\n<h3>2.1 Providing and Improving the Platform</h3>\r\n<ul>\r\n  <li>Creating, authenticating, and maintaining your account</li>\r\n  <li>Processing bookings, payments, and payouts</li>\r\n  <li>Enabling communication between Guests and Hosts</li>\r\n  <li>Displaying listings, maps, reviews, and other Platform content</li>\r\n  <li>Providing search and discovery features tailored to your vessel and preferences</li>\r\n  <li>Operating the messaging, review, and ratings systems</li>\r\n  <li>Improving search algorithms and recommendation systems</li>\r\n  <li>Developing and testing new Platform features</li>\r\n  <li>Conducting analytics, research, and performance monitoring</li>\r\n</ul>\r\n<h3>2.2 Safety and Trust</h3>\r\n<ul>\r\n  <li>Verifying the identity and credentials of users</li>\r\n  <li>Detecting, preventing, and investigating fraud, abuse, and security incidents</li>\r\n  <li>Enforcing our Terms of Service and other policies</li>\r\n  <li>Facilitating dispute resolution between Hosts and Guests</li>\r\n  <li>Protecting the rights, safety, and property of DockNow, its users, and the public</li>\r\n</ul>\r\n<h3>2.3 Communications</h3>\r\n<ul>\r\n  <li>Sending booking confirmations, receipts, and reminders</li>\r\n  <li>Delivering transactional notifications (account alerts, payout confirmations, cancellation notices)</li>\r\n  <li>Providing customer support and responding to inquiries</li>\r\n  <li>Sending marketing emails, newsletters, and promotional offers (only where you have opted in or where permitted by applicable law)</li>\r\n  <li>Conducting user surveys and requesting feedback</li>\r\n</ul>\r\n<h3>2.4 Legal and Compliance</h3>\r\n<ul>\r\n  <li>Complying with applicable legal obligations, including tax reporting, anti-money laundering, and maritime regulations</li>\r\n  <li>Responding to lawful requests from government authorities, courts, or regulators</li>\r\n  <li>Establishing, exercising, or defending legal claims</li>\r\n</ul>\r\n\r\n<h2>3. Legal Bases for Processing (EU/EEA Users)</h2>\r\n<p>If you are located in the European Union or European Economic Area, DockNow processes your personal data on the following legal bases under the General Data Protection Regulation (GDPR):</p>\r\n<ul>\r\n  <li><strong>Contract Performance:</strong> Processing necessary to provide the services you have requested (creating an account, processing bookings, facilitating payments)</li>\r\n  <li><strong>Legitimate Interests:</strong> Processing for fraud prevention, Platform security, analytics, and improving our services, where these interests are not overridden by your data protection rights</li>\r\n  <li><strong>Consent:</strong> Marketing communications, optional personalization features, and precise location tracking (which you may withdraw at any time)</li>\r\n  <li><strong>Legal Obligation:</strong> Processing required by applicable law, such as tax and regulatory compliance obligations</li>\r\n</ul>\r\n\r\n<h2>4. How We Share Your Information</h2>\r\n<p>DockNow does not sell your personal information to third parties. We share data only as described below:</p>\r\n<h3>4.1 Between Hosts and Guests</h3>\r\n<p>When you confirm a booking as a Guest, your full name, vessel name, vessel dimensions, arrival date, departure date, and any special requests are shared with the relevant Host. When a Host confirms a booking, their facility name, address, contact name, and contact phone number are shared with the Guest. Profile photos and public review histories are visible to all Platform users.</p>\r\n<h3>4.2 Service Providers</h3>\r\n<p>We share data with carefully vetted third-party vendors who perform services on our behalf, including payment processing (Stripe), cloud hosting (Amazon Web Services), email delivery (transactional and marketing), analytics, identity verification, customer support tools, and fraud detection. These providers are permitted to use your data only to perform services for DockNow and are contractually required to protect your data.</p>\r\n<h3>4.3 Legal Requirements and Safety</h3>\r\n<p>We may disclose your information to law enforcement agencies, courts, regulators, or other third parties when we believe in good faith that disclosure is necessary to: comply with a legal obligation or lawful request; protect the safety of any person; prevent or investigate suspected fraud, abuse, or illegal activity; or protect DockNow\'s rights, property, or legal interests.</p>\r\n<h3>4.4 Business Transfers</h3>\r\n<p>If DockNow is involved in a merger, acquisition, restructuring, or sale of all or a portion of its assets, your personal information may be transferred as part of that transaction. We will notify you via email and/or a prominent notice on the Platform before your information is transferred and becomes subject to a different privacy policy.</p>\r\n<h3>4.5 Aggregated and Anonymized Data</h3>\r\n<p>We may share aggregated, anonymized, or de-identified data that cannot reasonably be used to identify you — for example, reports on marina occupancy trends, regional boating patterns, or Platform usage statistics — with business partners, industry organizations, or the public.</p>\r\n\r\n<h2>5. Data Security</h2>\r\n<p>DockNow employs a comprehensive set of technical and organizational security measures designed to protect your personal information from unauthorized access, disclosure, alteration, and destruction. These measures include:</p>\r\n<ul>\r\n  <li><strong>Encryption in Transit:</strong> All data transmitted between your device and DockNow servers is encrypted using TLS 1.2 or higher.</li>\r\n  <li><strong>Encryption at Rest:</strong> Sensitive data fields in our database, including payment tokens and identity documents, are encrypted at rest using AES-256 or equivalent.</li>\r\n  <li><strong>Access Controls:</strong> Access to personal data by DockNow employees and contractors is governed by role-based permissions and is strictly limited to those with a legitimate business need.</li>\r\n  <li><strong>Vulnerability Management:</strong> We conduct regular security assessments, penetration testing, and code reviews of our Platform.</li>\r\n  <li><strong>Incident Response:</strong> We maintain a documented incident response plan. In the event of a data breach that poses a risk to your rights and freedoms, we will notify affected users and relevant authorities as required by applicable law.</li>\r\n</ul>\r\n<p>Despite these measures, no transmission over the internet and no data storage system can be guaranteed to be 100% secure. You are also responsible for the security of your account credentials. Enable two-factor authentication in your account settings for additional protection.</p>\r\n\r\n<h2>6. Cookies and Tracking Technologies</h2>\r\n<h3>6.1 Types of Cookies We Use</h3>\r\n<ul>\r\n  <li><strong>Essential Cookies:</strong> Required for core Platform functionality such as session management, authentication, and security. These cannot be disabled without rendering the Platform unusable.</li>\r\n  <li><strong>Functional Cookies:</strong> Store your preferences such as language settings, last search parameters, and saved filters to improve your experience.</li>\r\n  <li><strong>Analytics Cookies:</strong> Help us understand how users interact with the Platform by collecting aggregate data about page views, feature usage, and navigation paths. We use tools such as Google Analytics and our own internal analytics.</li>\r\n  <li><strong>Marketing Cookies:</strong> Used to deliver relevant advertisements to you on third-party platforms. We do not use marketing cookies to track your activity across unrelated websites.</li>\r\n</ul>\r\n<h3>6.2 Your Cookie Choices</h3>\r\n<p>You can manage your cookie preferences through your browser settings or through the cookie preference center available on the Platform. Disabling non-essential cookies may affect certain features of the Platform. For opt-out tools related to analytics and advertising, visit the Digital Advertising Alliance (optout.aboutads.info) or the Network Advertising Initiative (optout.networkadvertising.org).</p>\r\n\r\n<h2>7. Data Retention</h2>\r\n<p>We retain your personal information for as long as necessary to fulfill the purposes described in this Privacy Policy, or as required by applicable law. Our general retention practices are:</p>\r\n<ul>\r\n  <li><strong>Active Account Data:</strong> Retained for the duration of your account and for up to 3 years after account deletion, to resolve disputes, enforce our Terms, and comply with legal obligations.</li>\r\n  <li><strong>Booking and Transaction Records:</strong> Retained for a minimum of 7 years from the date of the transaction to comply with tax, financial reporting, and maritime record-keeping requirements.</li>\r\n  <li><strong>Message Communications:</strong> Retained for up to 2 years from the date of the last message in a conversation thread.</li>\r\n  <li><strong>Identity Verification Documents:</strong> Retained for the period required by applicable anti-money laundering or identity verification regulations, typically 5 years.</li>\r\n  <li><strong>Log and Analytics Data:</strong> Raw log data is retained for up to 12 months; anonymized or aggregated analytics data may be retained indefinitely.</li>\r\n  <li><strong>Marketing Consent Records:</strong> Retained for the duration of your consent period plus 3 years for audit purposes.</li>\r\n</ul>\r\n<p>Upon account deletion, we will delete or anonymize your personal data in accordance with these schedules, except where retention is required by law or for legitimate business purposes such as pending disputes.</p>\r\n\r\n<h2>8. Your Privacy Rights and Choices</h2>\r\n<p>Depending on your location, you may have the following rights regarding your personal information:</p>\r\n<ul>\r\n  <li><strong>Right to Access:</strong> Request a copy of the personal data DockNow holds about you, including information about how it is used and with whom it is shared.</li>\r\n  <li><strong>Right to Correction:</strong> Request correction of inaccurate or incomplete personal data. You can update most profile and vessel information directly in your account settings.</li>\r\n  <li><strong>Right to Deletion (\"Right to be Forgotten\"):</strong> Request deletion of your personal data. We will honor this request except where we are required by law to retain certain data (e.g., financial transaction records).</li>\r\n  <li><strong>Right to Data Portability:</strong> Receive a copy of your personal data in a commonly used, machine-readable format (e.g., JSON or CSV) that you can transfer to another service.</li>\r\n  <li><strong>Right to Object:</strong> Object to our processing of your personal data for direct marketing or based on our legitimate interests, in which case we will cease that processing unless we demonstrate compelling legitimate grounds.</li>\r\n  <li><strong>Right to Restrict Processing:</strong> Request that we restrict how we use your data while a complaint or objection is being resolved.</li>\r\n  <li><strong>Right to Withdraw Consent:</strong> Where we process data on the basis of your consent (e.g., marketing emails, precise location), you may withdraw that consent at any time without affecting the lawfulness of prior processing. You can unsubscribe from marketing emails via the unsubscribe link in any marketing email or through your notification settings.</li>\r\n</ul>\r\n<p>To exercise any of these rights, please submit a request to privacy@docknow.com. We will respond within 30 days. We may ask you to verify your identity before fulfilling a request to protect the security of your account.</p>\r\n\r\n<h2>9. California Privacy Rights (CCPA / CPRA)</h2>\r\n<p>If you are a California resident, the California Consumer Privacy Act (CCPA), as amended by the California Privacy Rights Act (CPRA), grants you additional rights:</p>\r\n<ul>\r\n  <li><strong>Right to Know:</strong> The right to know what personal information we collect, use, disclose, and sell (we do not sell personal information).</li>\r\n  <li><strong>Right to Delete:</strong> The right to request deletion of your personal information, subject to certain exceptions.</li>\r\n  <li><strong>Right to Correct:</strong> The right to request correction of inaccurate personal information.</li>\r\n  <li><strong>Right to Opt-Out of Sale/Sharing:</strong> We do not sell personal information or share it for cross-context behavioral advertising. If this changes, we will provide a \"Do Not Sell or Share My Personal Information\" link on the Platform.</li>\r\n  <li><strong>Right to Limit Use of Sensitive Personal Information:</strong> We do not use sensitive personal information for purposes beyond those permitted under CPRA.</li>\r\n  <li><strong>Non-Discrimination:</strong> We will not discriminate against you for exercising your CCPA/CPRA rights.</li>\r\n</ul>\r\n<p>To submit a CCPA/CPRA request, email privacy@docknow.com or call our dedicated privacy line at the contact information below. For authorized agent requests, we require written proof of the agent\'s authorization.</p>\r\n\r\n<h2>10. International Data Transfers</h2>\r\n<p>DockNow is based in the United States. If you access the Platform from outside the United States, your personal information will be transferred to and processed in the United States, where data protection laws may differ from those in your jurisdiction.</p>\r\n<p>For transfers of personal data from the European Economic Area (EEA), United Kingdom, or Switzerland, DockNow relies on Standard Contractual Clauses approved by the European Commission, or other appropriate transfer mechanisms recognized under applicable data protection law. For questions about these transfer mechanisms, contact privacy@docknow.com.</p>\r\n\r\n<h2>11. Children\'s Privacy</h2>\r\n<p>DockNow is intended for use only by individuals who are 18 years of age or older. We do not knowingly collect, use, or disclose personal information from anyone under 18. If we learn that we have collected personal information from a minor, we will promptly delete it. If you believe we have inadvertently collected information from a child under 18, please contact us immediately at privacy@docknow.com.</p>\r\n\r\n<h2>12. Third-Party Links and Services</h2>\r\n<p>The Platform may contain links to third-party websites, map services, weather tools, and other external services. This Privacy Policy does not apply to those third-party services. DockNow is not responsible for the privacy practices or content of any third-party site. We encourage you to review the privacy policies of any third-party services you use in connection with the Platform.</p>\r\n\r\n<h2>13. Do Not Track</h2>\r\n<p>Some browsers transmit \"Do Not Track\" (DNT) signals to websites. Because there is currently no industry standard for how to respond to DNT signals, DockNow does not currently alter its data collection or use practices in response to DNT signals. You can use the cookie preference center or opt-out tools referenced in Section 6 to control tracking technologies.</p>\r\n\r\n<h2>14. Changes to This Privacy Policy</h2>\r\n<p>DockNow may update this Privacy Policy from time to time to reflect changes in our data practices, legal requirements, or Platform features. When we make material changes, we will notify you by sending an email to the address associated with your account and/or by posting a prominent notice on the Platform at least 14 days before the changes take effect. We encourage you to review this Privacy Policy periodically. Your continued use of the Platform after the effective date of a revised Privacy Policy constitutes your acceptance of the changes.</p>\r\n\r\n<h2>15. Contact Us</h2>\r\n<p>If you have questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact:</p>\r\n<p><strong>DockNow Privacy Team</strong><br>Email: privacy@docknow.com<br>Support: support@docknow.com<br>Website: www.docknow.com</p>\r\n<p>If you are located in the European Union and believe we have not adequately addressed your privacy concerns, you have the right to lodge a complaint with the supervisory authority in your member state.</p>\n\n<h2>Mexico FMM / Immigration Documentation</h2>\n<p>When you book at a Mexico marina that requires Forma Migratoria Múltiple (FMM) assistance, DockNow may collect passport-related information (names, nationality, date of birth, sex, passport number, country of residence), vessel details, and Mexico stay information so we can pre-fill the official FMM form for your use.</p>\n<p>This information is used only to generate your FMM documents and related arrival kit materials, and to show marina hosts the crew roster for compliance assistance. DockNow does not replace Instituto Nacional de Migración (INM). Entry stamps and stay decisions are made solely by Mexican immigration authorities.</p>\n<p><strong>Retention:</strong> FMM crew and passport data are retained for the booking lifecycle (through your stay window), after which they are deleted or anonymized, unless a longer period is required by law or an unresolved compliance dispute.</p>\n<p>You are responsible for verifying that pre-filled forms match your passport before printing, signing, and presenting them.</p>', '<h1>Privacy Policy</h1>\r\n<p><strong>Effective Date: March 25, 2026</strong></p>\r\n<p>DockNow, LLC, a California limited liability company (\"DockNow\", \"we\", \"us\", or \"our\") is committed to protecting your privacy and being transparent about how we handle your personal information. This Privacy Policy describes the data we collect, why we collect it, how we use and share it, and the choices you have regarding your information when you use the DockNow website, mobile applications, and related services (collectively, the \"Platform\").</p>\r\n<p>By using DockNow, you agree to the collection and use of information in accordance with this Privacy Policy. Please read this document carefully.</p>\r\n\r\n<h2>1. Information We Collect</h2>\r\n<p>We collect information in three primary ways: information you give us directly, information generated automatically when you use our Platform, and information we obtain from third parties.</p>\r\n<h3>1.1 Information You Provide Directly</h3>\r\n<ul>\r\n  <li><strong>Account Registration:</strong> Full legal name, email address, phone number, and a hashed version of your password.</li>\r\n  <li><strong>Profile Information:</strong> Profile photo, bio, home port, communication preferences, and other optional profile details.</li>\r\n  <li><strong>Vessel Information:</strong> Vessel name, type, make and model, length, beam, draft, registration number, homeport, insurance provider, and policy number.</li>\r\n  <li><strong>Listings:</strong> Hosts provide facility descriptions, photographs, slip dimensions, amenity details, pricing, availability, and facility rules.</li>\r\n  <li><strong>Booking and Transaction Data:</strong> Reservation dates, vessel information, special requests, and related communications.</li>\r\n  <li><strong>Payment Information:</strong> Billing address and payment methods submitted through Stripe. DockNow does not store full card numbers.</li>\r\n  <li><strong>Communications:</strong> Messages to other users or to our support team.</li>\r\n  <li><strong>Reviews and Ratings:</strong> Written reviews and star ratings submitted after completed bookings.</li>\r\n</ul>\r\n<h3>1.2 Information Collected Automatically</h3>\r\n<ul>\r\n  <li><strong>Log Data:</strong> IP address, browser type, OS, referring URL, pages viewed, and timestamps.</li>\r\n  <li><strong>Device Information:</strong> Device identifiers, model, screen resolution, and network type.</li>\r\n  <li><strong>Location Data:</strong> Precise GPS location (with permission) or approximate location derived from IP address.</li>\r\n  <li><strong>Usage Analytics:</strong> How users navigate the Platform, feature usage, and performance data.</li>\r\n  <li><strong>Cookies:</strong> See Section 6 for full details.</li>\r\n</ul>\r\n\r\n<h2>2. How We Use Your Information</h2>\r\n<ul>\r\n  <li>Creating, authenticating, and maintaining your account</li>\r\n  <li>Processing bookings, payments, and payouts</li>\r\n  <li>Enabling communication between Guests and Hosts</li>\r\n  <li>Providing search and discovery features tailored to your vessel and preferences</li>\r\n  <li>Detecting, preventing, and investigating fraud and security incidents</li>\r\n  <li>Sending booking confirmations, receipts, reminders, and support responses</li>\r\n  <li>Sending marketing emails where you have opted in</li>\r\n  <li>Complying with applicable legal obligations</li>\r\n</ul>\r\n\r\n<h2>3. How We Share Your Information</h2>\r\n<p>DockNow does not sell your personal information. We share data only as follows:</p>\r\n<ul>\r\n  <li><strong>Between Hosts and Guests:</strong> Booking details are shared with the relevant Host or Guest upon booking confirmation.</li>\r\n  <li><strong>Service Providers:</strong> Stripe (payments), AWS (hosting), email delivery, analytics, identity verification, and fraud detection vendors.</li>\r\n  <li><strong>Legal Requirements:</strong> When required by applicable law, court order, or to protect safety.</li>\r\n  <li><strong>Business Transfers:</strong> In connection with a merger, acquisition, or sale of assets.</li>\r\n</ul>\r\n\r\n<h2>4. Data Security</h2>\r\n<p>We use TLS encryption in transit, AES-256 encryption at rest, role-based access controls, regular security assessments, and a documented incident response plan to protect your data.</p>\r\n\r\n<h2>5. Cookies</h2>\r\n<p>We use essential, functional, analytics, and marketing cookies. You can manage preferences through your browser or our cookie preference center. Disabling non-essential cookies may affect Platform features.</p>\r\n\r\n<h2>6. Data Retention</h2>\r\n<ul>\r\n  <li><strong>Active Account Data:</strong> Duration of account plus 3 years after deletion</li>\r\n  <li><strong>Booking and Transaction Records:</strong> Minimum 7 years</li>\r\n  <li><strong>Message Communications:</strong> Up to 2 years from last message</li>\r\n  <li><strong>Log Data:</strong> Up to 12 months (anonymized data retained indefinitely)</li>\r\n</ul>\r\n\r\n<h2>7. Your Privacy Rights</h2>\r\n<p>You may have the right to access, correct, delete, port, object to, or restrict processing of your personal data. Submit requests to privacy@docknow.com. We will respond within 30 days.</p>\r\n\r\n<h2>8. California Privacy Rights (CCPA / CPRA)</h2>\r\n<p>California residents have the right to know, delete, correct, and opt out of the sale of personal information. We do not sell personal information. Submit CCPA/CPRA requests to privacy@docknow.com.</p>\r\n\r\n<h2>9. Children\'s Privacy</h2>\r\n<p>DockNow is for users 18 and older. We do not knowingly collect data from minors. Contact privacy@docknow.com if you believe we have done so inadvertently.</p>\r\n\r\n<h2>10. Changes to This Policy</h2>\r\n<p>We will notify you of material changes by email and/or Platform notice at least 14 days before they take effect. Continued use after the effective date constitutes acceptance.</p>\r\n\r\n<h2>11. Contact Us</h2>\r\n<p><strong>DockNow Privacy Team</strong><br>Email: privacy@docknow.com<br>Support: support@docknow.com<br>Website: www.docknow.com</p>', '2026-07-15 00:14:55');

-- --------------------------------------------------------

--
-- Table structure for table `coupons`
--

CREATE TABLE `coupons` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED DEFAULT NULL,
  `code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `discount_type` enum('percentage','fixed') COLLATE utf8mb4_unicode_ci NOT NULL,
  `discount_value` decimal(10,2) NOT NULL,
  `min_days` int(10) UNSIGNED DEFAULT NULL,
  `max_uses` int(10) UNSIGNED DEFAULT NULL,
  `times_used` int(10) UNSIGNED DEFAULT '0',
  `valid_from` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `valid_until` timestamp NOT NULL DEFAULT '0000-00-00 00:00:00',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `coupons`
--

INSERT INTO `coupons` (`id`, `marina_id`, `code`, `description`, `discount_type`, `discount_value`, `min_days`, `max_uses`, `times_used`, `valid_from`, `valid_until`, `is_active`, `created_at`, `updated_at`) VALUES
(4, NULL, 'FIRSTTIME', 'First time booking discount - any marina', 'percentage', 10.00, 2, 1000, 0, '2024-01-01 06:00:00', '2026-01-01 05:59:59', 1, '2025-11-29 23:46:15', '2025-11-29 23:46:15');

-- --------------------------------------------------------

--
-- Table structure for table `environment_keys`
--

CREATE TABLE `environment_keys` (
  `id` int(10) UNSIGNED NOT NULL,
  `title` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Service name, e.g. stripe',
  `type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Key type: publishable | secret | webhook',
  `key_string` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'The actual key value',
  `is_test` tinyint(1) NOT NULL DEFAULT '1' COMMENT '1 = test/sandbox, 0 = live/production',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `environment_keys`
--

INSERT INTO `environment_keys` (`id`, `title`, `type`, `key_string`, `is_test`, `created_at`, `updated_at`) VALUES
(1, 'stripe', 'publishable', 'pk_test_51SZdUKGnfvtfvDArO6TeeonBAF2bA2dzqxT3wwNzxeJQfILmHr6QjjECYyxzGf7uUGSB8r8LWTYiBL5MJjpOkO9l00oyXP6NRL', 1, '2026-02-23 23:51:17', '2026-03-13 23:07:30'),
(2, 'stripe', 'secret', 'sk_test_REDACTED_SET_IN_DB', 1, '2026-02-23 23:51:17', '2026-03-13 23:07:18'),
(3, 'stripe', 'publishable', '', 0, '2026-02-23 23:51:17', '2026-02-23 23:51:17'),
(4, 'stripe', 'secret', '', 0, '2026-02-23 23:51:17', '2026-02-23 23:51:17');

-- --------------------------------------------------------

--
-- Table structure for table `faq_categories`
--

CREATE TABLE `faq_categories` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `name_es` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description_es` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `icon` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'FaQuestionCircle',
  `order_index` int(10) UNSIGNED DEFAULT '0',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `faq_categories`
--

INSERT INTO `faq_categories` (`id`, `name`, `slug`, `description`, `icon`, `order_index`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Getting Started', 'getting-started', 'Learn the basics of using DockNow', 'FaRocket', 1, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(2, 'Booking & Reservations', 'booking-reservations', 'Everything about making and managing bookings', 'FaCalendarCheck', 2, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(3, 'Payments & Pricing', 'payments-pricing', 'Payment methods, refunds, and pricing information', 'FaCreditCard', 3, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(4, 'Marina Information', 'marina-information', 'Details about marinas, amenities, and locations', 'FaAnchor', 4, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(5, 'Account Management', 'account-management', 'Managing your DockNow account and profile', 'FaUser', 5, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(6, 'Cancellations & Refunds', 'cancellations-refunds', 'Cancellation policies and refund processes', 'FaUndoAlt', 6, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(7, 'Technical Support', 'technical-support', 'Technical issues and troubleshooting', 'FaTools', 7, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48');

-- --------------------------------------------------------

--
-- Table structure for table `faq_questions`
--

CREATE TABLE `faq_questions` (
  `id` int(10) UNSIGNED NOT NULL,
  `category_id` int(10) UNSIGNED NOT NULL,
  `question` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `answer` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `question_es` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `answer_es` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `slug` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `order_index` int(10) UNSIGNED DEFAULT '0',
  `views_count` int(10) UNSIGNED DEFAULT '0',
  `helpful_count` int(10) UNSIGNED DEFAULT '0',
  `not_helpful_count` int(10) UNSIGNED DEFAULT '0',
  `is_featured` tinyint(1) DEFAULT '0',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `faq_questions`
--

INSERT INTO `faq_questions` (`id`, `category_id`, `question`, `answer`, `slug`, `order_index`, `views_count`, `helpful_count`, `not_helpful_count`, `is_featured`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 1, 'What is DockNow and how does it work?', 'DockNow is a marina slip booking platform that connects boaters with marinas worldwide. Simply search for available slips by location and dates, select your preferred marina, and book instantly with secure payment. You\'ll receive immediate confirmation and can manage your reservations through your account dashboard.', 'what-is-docknow', 1, 0, 0, 0, 1, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(2, 1, 'Do I need to create an account to book a slip?', 'Yes, you need to create a free account to complete a booking. This allows you to manage your reservations, save your boat details, and receive booking confirmations. Creating an account only takes a minute and uses secure, passwordless authentication.', 'need-account-to-book', 2, 0, 0, 0, 1, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(3, 1, 'How do I search for available marina slips?', 'Use our search bar on the homepage or marinas page. Enter your desired location, check-in and check-out dates, and optionally filter by boat length, amenities, and price range. You\'ll see all available marinas that match your criteria with real-time availability.', 'how-to-search-slips', 3, 0, 0, 0, 1, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(4, 2, 'How do I make a reservation?', 'After finding your preferred marina, click \"Book Now\", select your slip type and check-in/check-out dates, enter your boat details, and complete the secure payment. You\'ll receive instant confirmation via email with all booking details and marina contact information.', 'how-to-make-reservation', 1, 0, 0, 0, 1, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(5, 2, 'Can I modify my reservation after booking?', 'Reservation modifications depend on the marina\'s policies and availability. Log into your account, go to \"My Bookings\", and click \"Modify Reservation\". Some changes may incur additional fees or be subject to the marina\'s modification policy.', 'modify-reservation', 2, 0, 0, 0, 1, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(6, 2, 'What happens after I book a slip?', 'You\'ll receive an immediate booking confirmation email with your reservation details, marina contact information, check-in instructions, and any special requirements. You can also view all details in your account dashboard under \"My Bookings\".', 'after-booking', 3, 0, 0, 0, 1, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(7, 2, 'How far in advance can I book?', 'Booking availability varies by marina, but most allow reservations up to 12 months in advance. Popular locations and peak seasons fill up quickly, so we recommend booking as early as possible, especially for holiday periods and summer months.', 'how-far-advance-book', 4, 0, 0, 0, 0, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(8, 3, 'What payment methods do you accept?', 'We accept all major credit and debit cards (Visa, Mastercard, American Express, Discover) through our secure Stripe payment processor. All transactions are encrypted and PCI-compliant for your security.', 'payment-methods', 1, 0, 0, 0, 1, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(9, 3, 'When will I be charged for my booking?', 'Payment is processed immediately upon booking confirmation. Some marinas may require a deposit only, with the remaining balance due before check-in. Full payment details are shown before you complete your reservation.', 'when-charged', 2, 0, 0, 0, 1, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(10, 3, 'Are there any additional fees?', 'The price shown includes the slip rental fee. Some marinas may charge additional fees for electricity, water usage, fuel, or other services directly. These are clearly indicated on the marina\'s listing page and in your booking confirmation.', 'additional-fees', 3, 0, 0, 0, 1, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(11, 3, 'Is my payment information secure?', 'Absolutely. All payments are processed through Stripe, a PCI Level 1 certified payment processor. We never store your complete credit card details on our servers. All transactions use 256-bit SSL encryption for maximum security.', 'payment-security', 4, 0, 0, 0, 0, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(12, 4, 'How do I know if a marina can accommodate my boat?', 'Each marina listing displays detailed specifications including maximum boat length, beam width, and draft depth. Always verify your boat\'s dimensions fit within the slip\'s specifications before booking. Contact the marina directly if you have specific requirements.', 'boat-accommodation', 1, 0, 0, 0, 1, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(13, 4, 'What amenities are included with my slip?', 'Amenities vary by marina and are clearly listed on each marina\'s page. Common amenities include electricity, water hookups, WiFi, restrooms, showers, and security. Premium marinas may offer additional services like fuel docks, pump-out stations, and concierge services.', 'included-amenities', 2, 0, 0, 0, 1, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(14, 4, 'Can I visit a marina before booking?', 'Yes! We encourage you to contact marinas directly to arrange a visit or ask questions. Contact information is available on each marina\'s listing page. Many marinas offer virtual tours or detailed photos to help with your decision.', 'visit-before-booking', 3, 0, 0, 0, 0, 1, '2026-01-30 19:41:48', '2026-01-30 19:41:48'),
(15, 5, 'How do I create an account?', 'Click \"Sign In\" at the top of any page, enter your email address, and we\'ll send you a secure verification code. No password needed! Enter the code to access your account. It\'s fast, secure, and hassle-free.', 'create-account', 1, 0, 0, 0, 1, 1, '2026-01-30 19:41:49', '2026-01-30 19:41:49'),
(16, 5, 'I forgot my password. What should I do?', 'DockNow uses passwordless authentication - you don\'t need to remember any passwords! Simply click \"Sign In\", enter your email, and we\'ll send you a new verification code each time you log in.', 'forgot-password', 2, 0, 0, 0, 1, 1, '2026-01-30 19:41:49', '2026-01-30 19:41:49'),
(17, 5, 'How do I update my profile information?', 'Log into your account and click on your profile icon, then select \"Settings\" or \"Profile\". You can update your name, email, phone number, boat details, and notification preferences from there.', 'update-profile', 3, 0, 0, 0, 0, 1, '2026-01-30 19:41:49', '2026-01-30 19:41:49'),
(18, 6, 'What is your cancellation policy?', 'Cancellation policies vary by marina. Most marinas offer free cancellation up to 48-72 hours before check-in. The specific cancellation policy is shown on the marina\'s listing and in your booking confirmation email. Late cancellations may incur fees.', 'cancellation-policy', 1, 0, 0, 0, 1, 1, '2026-01-30 19:41:49', '2026-01-30 19:41:49'),
(19, 6, 'How do I cancel my reservation?', 'Log into your account, go to \"My Bookings\", find your reservation, and click \"Cancel Booking\". Follow the prompts to confirm cancellation. You\'ll receive a cancellation confirmation email, and eligible refunds are processed within 5-10 business days.', 'how-to-cancel', 2, 0, 0, 0, 1, 1, '2026-01-30 19:41:49', '2026-01-30 19:41:49'),
(20, 6, 'How long do refunds take?', 'Refunds are processed immediately upon cancellation approval, but may take 5-10 business days to appear in your account depending on your bank or card issuer. You\'ll receive email confirmation once the refund is processed.', 'refund-timing', 3, 0, 0, 0, 1, 1, '2026-01-30 19:41:49', '2026-01-30 19:41:49'),
(21, 7, 'I\'m having trouble completing my booking. What should I do?', 'First, ensure you\'re using a supported browser (Chrome, Firefox, Safari, or Edge). Clear your cache and cookies, then try again. If the issue persists, please submit a support ticket with details about the error message you\'re seeing, and our team will assist you promptly.', 'booking-trouble', 1, 0, 0, 0, 1, 1, '2026-01-30 19:41:49', '2026-01-30 19:41:49'),
(22, 7, 'Why am I not receiving email confirmations?', 'Check your spam/junk folder first. Add support@docknow.app and noreply@docknow.app to your contacts to ensure our emails reach your inbox. If you still don\'t receive emails, submit a support ticket and we\'ll verify your email address and resend confirmations.', 'no-email-confirmation', 2, 0, 0, 0, 1, 1, '2026-01-30 19:41:49', '2026-01-30 19:41:49'),
(23, 7, 'The website is not loading properly. How can I fix this?', 'Try clearing your browser cache and cookies, or use a different browser. Ensure your internet connection is stable. If issues persist, try accessing the site in incognito/private mode. For ongoing problems, contact our support team with details about your browser and device.', 'site-not-loading', 3, 0, 0, 0, 0, 1, '2026-01-30 19:41:49', '2026-01-30 19:41:49');

-- --------------------------------------------------------

--
-- Table structure for table `fmm_concierge_sessions`
--

CREATE TABLE `fmm_concierge_sessions` (
  `id` int(10) UNSIGNED NOT NULL,
  `booking_id` int(10) UNSIGNED DEFAULT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `status` enum('draft','payment_pending','manifest_ready','submitted','authorized','fmm_ready','expired') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `port_of_entry_code` varchar(16) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `inm_port_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `vessel_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `vessel_registration` varchar(128) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `arrival_date` date DEFAULT NULL,
  `crew_count` tinyint(3) UNSIGNED NOT NULL DEFAULT '0',
  `destination_city` varchar(128) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `destination_state` varchar(128) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `stay_address` varchar(512) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `travel_purpose` enum('turismo','tripulacion','negocios','transito','estudios','otro') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `entry_mode` enum('maritime','air','land') COLLATE utf8mb4_unicode_ci DEFAULT 'maritime',
  `manifest_file_url` text COLLATE utf8mb4_unicode_ci,
  `banjercito_receipt_url` text COLLATE utf8mb4_unicode_ci,
  `inm_authorization_url` text COLLATE utf8mb4_unicode_ci,
  `fmm_document_url` text COLLATE utf8mb4_unicode_ci,
  `concierge_tier` enum('self_serve','smart_verify','agent') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'self_serve',
  `attestation_accepted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `fmm_concierge_sessions`
--

INSERT INTO `fmm_concierge_sessions` (`id`, `booking_id`, `user_id`, `marina_id`, `status`, `port_of_entry_code`, `inm_port_email`, `vessel_name`, `vessel_registration`, `arrival_date`, `crew_count`, `destination_city`, `destination_state`, `stay_address`, `travel_purpose`, `entry_mode`, `manifest_file_url`, `banjercito_receipt_url`, `inm_authorization_url`, `fmm_document_url`, `concierge_tier`, `attestation_accepted_at`, `created_at`, `updated_at`) VALUES
(1, NULL, 7, 29, 'draft', 'ENSENADA', 'BC_ensenada@inami.gob.mx', 'Boat Test', 'MX-1234', '0000-00-00', 2, 'Cabo San Lucas', 'Baja California', 'IGY Marina Cabo San Lucas', 'tripulacion', 'maritime', NULL, NULL, NULL, NULL, 'self_serve', '2026-07-15 00:22:30', '2026-07-15 00:22:13', '2026-07-15 00:22:30');

-- --------------------------------------------------------

--
-- Table structure for table `fmm_crew_members`
--

CREATE TABLE `fmm_crew_members` (
  `id` int(10) UNSIGNED NOT NULL,
  `session_id` int(10) UNSIGNED NOT NULL,
  `first_name` varchar(128) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `last_name` varchar(128) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `full_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nationality` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `passport_number` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `date_of_birth` date DEFAULT NULL,
  `sex` enum('male','female') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `country_of_residence` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `has_mexican_immigration_document` tinyint(1) NOT NULL DEFAULT '0',
  `immigration_form_number` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role` enum('captain','crew','passenger') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'passenger',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `fmm_crew_members`
--

INSERT INTO `fmm_crew_members` (`id`, `session_id`, `first_name`, `last_name`, `full_name`, `nationality`, `passport_number`, `date_of_birth`, `sex`, `country_of_residence`, `has_mexican_immigration_document`, `immigration_form_number`, `role`, `created_at`) VALUES
(7, 1, 'John William', 'Doe', 'John William Doe', 'US', 'A12345678', '0000-00-00', 'male', 'US', 0, NULL, 'captain', '2026-07-15 00:22:31'),
(8, 1, 'Maria Elena', 'Garcia', 'Maria Elena Garcia', 'US', 'P98765432', '0000-00-00', 'female', 'US', 0, NULL, 'crew', '2026-07-15 00:22:31');

-- --------------------------------------------------------

--
-- Table structure for table `guest_signup_codes`
-- (verify-first guest sign-up; codes and tokens stored as SHA-256 only)
--

CREATE TABLE `guest_signup_codes` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code_hash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'sha256(email:code)',
  `failed_attempts` tinyint UNSIGNED NOT NULL DEFAULT '0',
  `expires_at` datetime NOT NULL COMMENT 'UTC',
  `verified_at` datetime DEFAULT NULL COMMENT 'UTC; code accepted',
  `signup_token_hash` char(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'sha256 of the one-time token that finishes sign-up',
  `consumed_at` datetime DEFAULT NULL COMMENT 'UTC; account created',
  `created_at` datetime NOT NULL COMMENT 'UTC',
  PRIMARY KEY (`id`),
  KEY `idx_guest_signup_email_created` (`email`,`created_at`),
  UNIQUE KEY `uq_guest_signup_token` (`signup_token_hash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `guest_step_submissions`
--

CREATE TABLE `guest_step_submissions` (
  `id` int(10) UNSIGNED NOT NULL,
  `booking_id` int(10) UNSIGNED NOT NULL,
  `step_id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `form_data` json NOT NULL COMMENT 'JSON object containing all field submissions',
  `is_completed` tinyint(1) DEFAULT '0',
  `completed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `verification_session_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `verification_status` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Guest submissions for pre-checkout steps';

-- --------------------------------------------------------

--
-- Table structure for table `guest_step_uploads`
--

CREATE TABLE `guest_step_uploads` (
  `id` int(10) UNSIGNED NOT NULL,
  `submission_id` int(10) UNSIGNED NOT NULL,
  `field_id` int(10) UNSIGNED NOT NULL,
  `file_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_path` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_size` int(10) UNSIGNED NOT NULL COMMENT 'Size in bytes',
  `file_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `uploaded_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `review_status` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `expires_at` date DEFAULT NULL COMMENT 'Optional document expiry for host alerts',
  `review_note` text COLLATE utf8mb4_unicode_ci,
  `rejection_reason` text COLLATE utf8mb4_unicode_ci,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `reviewed_by_host_id` int(10) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='File uploads for pre-checkout step fields';

-- --------------------------------------------------------

--
-- Table structure for table `guest_step_field_reviews`
--

CREATE TABLE `guest_step_field_reviews` (
  `id` int(10) UNSIGNED NOT NULL,
  `submission_id` int(10) UNSIGNED NOT NULL,
  `field_id` int(10) UNSIGNED NOT NULL,
  `field_value` text COLLATE utf8mb4_unicode_ci,
  `review_status` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `review_note` text COLLATE utf8mb4_unicode_ci,
  `rejection_reason` text COLLATE utf8mb4_unicode_ci,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `reviewed_by_host_id` int(10) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Marina review of non-file pre-checkout field values';

-- --------------------------------------------------------

--
-- Table structure for table `home_visitors`
--

CREATE TABLE `home_visitors` (
  `id` int(11) NOT NULL,
  `session_id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` text COLLATE utf8mb4_unicode_ci,
  `referrer` text COLLATE utf8mb4_unicode_ci,
  `country_code` varchar(2) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `city` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `device_type` enum('desktop','mobile','tablet','other') COLLATE utf8mb4_unicode_ci DEFAULT 'other',
  `browser` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `os` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `landing_page` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `visited_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `home_visitors`
--

INSERT INTO `home_visitors` (`id`, `session_id`, `ip_address`, `user_agent`, `referrer`, `country_code`, `city`, `device_type`, `browser`, `os`, `landing_page`, `visited_at`) VALUES
(1, 'c86fbdd8-b9d2-478b-b6eb-00ef531a3098', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-05 01:04:14'),
(2, 'c86fbdd8-b9d2-478b-b6eb-00ef531a3098', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-05 01:04:14'),
(3, 'c86fbdd8-b9d2-478b-b6eb-00ef531a3098', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-05 01:06:15'),
(4, 'c86fbdd8-b9d2-478b-b6eb-00ef531a3098', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-05 01:06:15'),
(5, 'c86fbdd8-b9d2-478b-b6eb-00ef531a3098', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-05 01:23:26'),
(6, 'c86fbdd8-b9d2-478b-b6eb-00ef531a3098', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-05 01:23:26'),
(7, 'c86fbdd8-b9d2-478b-b6eb-00ef531a3098', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-05 01:26:09'),
(8, 'c86fbdd8-b9d2-478b-b6eb-00ef531a3098', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-05 01:26:09'),
(9, 'c86fbdd8-b9d2-478b-b6eb-00ef531a3098', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-05 01:28:50'),
(10, 'c86fbdd8-b9d2-478b-b6eb-00ef531a3098', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-05 01:28:50'),
(11, 'c86fbdd8-b9d2-478b-b6eb-00ef531a3098', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-05 01:30:08'),
(12, 'c86fbdd8-b9d2-478b-b6eb-00ef531a3098', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-05 01:30:08'),
(13, 'c86fbdd8-b9d2-478b-b6eb-00ef531a3098', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-05 01:32:59'),
(14, 'c86fbdd8-b9d2-478b-b6eb-00ef531a3098', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-05 01:32:59'),
(15, '3479d4b1-363b-44a1-b40b-f8776e85816c', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-06 18:33:19'),
(16, '3479d4b1-363b-44a1-b40b-f8776e85816c', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-06 18:33:19'),
(17, 'test-123', '::1', 'curl/8.7.1', NULL, NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-06 18:33:25'),
(18, 'test-validation-123', '::1', 'curl/8.7.1', NULL, NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-06 18:37:38'),
(19, '3479d4b1-363b-44a1-b40b-f8776e85816c', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-06 18:43:37'),
(20, '3479d4b1-363b-44a1-b40b-f8776e85816c', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-06 18:43:37'),
(21, 'f92b750c-5e41-4a63-a006-070110cc4efb', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-07 00:17:33'),
(22, 'f92b750c-5e41-4a63-a006-070110cc4efb', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-07 00:17:33'),
(23, 'f92b750c-5e41-4a63-a006-070110cc4efb', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-07 00:32:06'),
(24, 'f92b750c-5e41-4a63-a006-070110cc4efb', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-07 00:32:06'),
(25, 'aa2142e9-50ca-4e21-9f4e-d4e8d444a7f6', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-07 01:33:55'),
(26, 'aa2142e9-50ca-4e21-9f4e-d4e8d444a7f6', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-07 01:33:55'),
(27, 'aa2142e9-50ca-4e21-9f4e-d4e8d444a7f6', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-07 01:35:15'),
(28, 'aa2142e9-50ca-4e21-9f4e-d4e8d444a7f6', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-07 01:35:15'),
(29, 'aa2142e9-50ca-4e21-9f4e-d4e8d444a7f6', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-07 01:36:21'),
(30, '4a22e336-9a4e-499a-af88-84333e1b5427', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-07 02:44:05'),
(31, 'c65c1d72-1cf1-494a-bd8b-09443591c9c5', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-16 03:43:16'),
(32, '66db0363-a307-49d7-9644-4771bd4ac1b7', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-16 21:41:02'),
(33, '0164ba78-703a-417e-ade7-5ba791f812d7', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-19 04:55:34'),
(34, 'b3fd91b3-ecc5-408c-bfc2-4b887d8d3b4a', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-19 17:53:54'),
(35, 'b3fd91b3-ecc5-408c-bfc2-4b887d8d3b4a', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2025-12-19 17:56:54'),
(36, '67119b50-6fbe-4c39-9fe3-9e7170cc1c89', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2026-01-27 04:20:52'),
(37, '6c3fce64-df82-4678-9318-948a12322870', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2026-01-27 05:42:45'),
(38, 'b04ca797-e5de-435b-af8b-073d10841c65', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2026-01-27 15:53:37'),
(39, 'bc383af5-08f3-40c1-abbb-a67ae88207cd', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2026-01-29 20:52:43'),
(40, '3e8c754f-d2c9-4cf4-84d4-745045d5f59b', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2026-01-29 21:35:08'),
(41, '91d11dea-b28a-45d5-bd2a-ff4ee5d4d0d7', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15', 'http://localhost:3000/', NULL, NULL, 'desktop', 'safari', 'macos', '/', '2026-02-13 01:24:08'),
(42, '6b409635-9dba-4133-bc08-c3fb791707ae', '::1', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36', 'http://localhost:3000/', NULL, NULL, 'desktop', 'chrome', 'macos', '/', '2026-02-13 01:24:38');

-- --------------------------------------------------------

--
-- Stand-in structure for view `home_visitor_stats`
-- (See below for the actual view)
--
CREATE TABLE `home_visitor_stats` (
`visit_date` date
,`total_visits` bigint(21)
,`unique_visitors` bigint(21)
,`desktop_visits` decimal(23,0)
,`mobile_visits` decimal(23,0)
,`tablet_visits` decimal(23,0)
,`countries_count` bigint(21)
,`referrer_count` bigint(21)
);

-- --------------------------------------------------------

--
-- Table structure for table `hosts`
--

CREATE TABLE `hosts` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED DEFAULT NULL,
  `role` enum('primary','manager','staff') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'manager',
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone_code` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `country_code` varchar(3) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `profile_image_url` text COLLATE utf8mb4_unicode_ci,
  `company_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `email_verified` tinyint(1) DEFAULT '0',
  `preferred_locale` varchar(5) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Host admin UI locale (en, es)',
  `notification_prefs_json` json DEFAULT NULL COMMENT 'Per-channel prefs: { email: { task_assigned: true, ... }, in_app: {...} }',
  `is_platform_admin` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'DockNow staff: access to every marina conversation',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Marina host accounts for CRM access';

--
-- Dumping data for table `hosts`
--

INSERT INTO `hosts` (`id`, `marina_id`, `role`, `email`, `full_name`, `phone`, `phone_code`, `country_code`, `profile_image_url`, `company_name`, `is_active`, `email_verified`, `created_at`, `updated_at`) VALUES
(1, 10, 'primary', 'axgoomez@gmail.com', 'Alex Gomez', '4741400363', '+52', 'MX', NULL, NULL, 1, 1, '2025-11-29 23:46:15', '2026-02-19 23:12:24'),
(12, NULL, 'primary', 'seanmoustakas@gmail.com', 'Sean Stanley', '7143575714', '+1', 'US', NULL, NULL, 1, 1, '2026-03-04 21:42:55', '2026-03-04 21:42:55'),
(14, 39, 'manager', 'alex@docknow.com', 'Alex Gomez', NULL, '+1', 'US', NULL, 'DockNow', 1, 1, '2026-09-03 16:12:00', '2026-09-03 16:12:00'),
(15, 39, 'manager', 'sean@docknow.com', 'Sean Admin', NULL, '+1', 'US', NULL, 'DockNow', 1, 1, '2026-09-03 16:12:00', '2026-09-03 16:12:00');

-- --------------------------------------------------------

--
-- Table structure for table `host_sessions`
--

CREATE TABLE `host_sessions` (
  `id` int(10) UNSIGNED NOT NULL,
  `host_id` int(10) UNSIGNED NOT NULL,
  `verification_code` varchar(6) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_verified` tinyint(1) DEFAULT '0',
  `expires_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Authentication sessions for hosts';

--
-- Dumping data for table `host_sessions`
--

INSERT INTO `host_sessions` (`id`, `host_id`, `verification_code`, `is_verified`, `expires_at`, `created_at`) VALUES
(1, 1, '877634', 1, '2025-12-03 03:43:18', '2025-12-03 03:42:50'),
(2, 1, '906284', 1, '2025-12-03 03:50:41', '2025-12-03 03:50:28'),
(3, 1, '375912', 1, '2025-12-05 01:15:10', '2025-12-05 01:14:50'),
(4, 1, '296150', 1, '2025-12-05 01:33:23', '2025-12-05 01:33:12'),
(5, 1, '926862', 1, '2025-12-07 00:18:07', '2025-12-07 00:17:52'),
(6, 1, '158315', 1, '2025-12-07 00:19:05', '2025-12-07 00:18:53'),
(7, 1, '230261', 1, '2025-12-07 00:32:33', '2025-12-07 00:32:20'),
(8, 1, '847215', 1, '2025-12-16 03:44:02', '2025-12-16 03:43:42'),
(9, 1, '571364', 1, '2025-12-19 05:02:42', '2025-12-19 05:02:25'),
(10, 1, '670761', 1, '2025-12-19 05:09:20', '2025-12-19 05:09:07'),
(11, 1, '951413', 1, '2025-12-19 05:11:24', '2025-12-19 05:11:09'),
(12, 1, '312251', 1, '2025-12-19 05:15:24', '2025-12-19 05:14:57'),
(13, 1, '580015', 1, '2025-12-19 05:16:41', '2025-12-19 05:16:27'),
(14, 1, '488846', 1, '2025-12-19 05:24:08', '2025-12-19 05:23:58'),
(15, 1, '821002', 1, '2025-12-19 17:56:20', '2025-12-19 17:56:03'),
(16, 1, '484777', 1, '2026-01-27 04:30:42', '2026-01-27 04:30:27'),
(17, 1, '671269', 0, '2026-02-13 01:39:17', '2026-02-13 01:24:17'),
(18, 1, '235745', 1, '2026-02-13 01:25:01', '2026-02-13 01:24:47'),
(19, 1, '606222', 1, '2026-02-16 22:12:12', '2026-02-16 22:11:56'),
(20, 1, '635458', 1, '2026-02-19 22:44:30', '2026-02-19 22:44:17'),
(21, 1, '274510', 1, '2026-02-19 22:53:39', '2026-02-19 22:53:24'),
(22, 1, '385772', 0, '2026-02-19 23:20:28', '2026-02-19 23:05:28'),
(23, 1, '601169', 1, '2026-02-19 23:07:20', '2026-02-19 23:07:08'),
(24, 1, '896689', 1, '2026-03-02 17:39:36', '2026-03-02 17:39:21'),
(25, 1, '762324', 1, '2026-03-04 21:38:19', '2026-03-04 21:38:07'),
(26, 1, '331945', 0, '2026-03-26 03:01:59', '2026-03-26 02:46:59'),
(27, 1, '851218', 0, '2026-03-26 03:04:30', '2026-03-26 02:49:30'),
(28, 1, '463987', 1, '2026-03-26 02:51:16', '2026-03-26 02:50:52'),
(29, 12, '228402', 1, '2026-04-29 05:30:54', '2026-04-29 05:30:35'),
(30, 1, '367726', 1, '2026-05-07 21:11:05', '2026-05-07 21:10:51'),
(31, 13, '888986', 1, '2026-05-07 21:26:37', '2026-05-07 21:26:19'),
(32, 1, '652908', 1, '2026-06-01 16:32:01', '2026-06-01 16:31:42'),
(33, 13, '673972', 1, '2026-06-01 20:20:45', '2026-06-01 20:19:59'),
(34, 1, '828374', 1, '2026-06-02 17:11:28', '2026-06-02 17:11:02');

-- --------------------------------------------------------

--
-- Table structure for table `host_notifications`
--

CREATE TABLE `host_notifications` (
  `id` int(10) UNSIGNED NOT NULL,
  `host_id` int(10) UNSIGNED NOT NULL,
  `event_key` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `body` text COLLATE utf8mb4_unicode_ci,
  `link_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `booking_id` int(10) UNSIGNED DEFAULT NULL,
  `read_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Marina host in-app notifications';

-- --------------------------------------------------------

--
-- Table structure for table `marinas`
--

CREATE TABLE `marinas` (
  `id` int(10) UNSIGNED NOT NULL,
  `host_id` int(10) UNSIGNED DEFAULT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `business_type_id` int(10) UNSIGNED DEFAULT NULL,
  `price_per_day` decimal(10,2) NOT NULL,
  `pricing_model` enum('flat_slip','per_foot_tiered') NOT NULL DEFAULT 'flat_slip' COMMENT 'How slip fees are calculated',
  `dimension_unit` enum('feet','meters') NOT NULL DEFAULT 'feet' COMMENT 'Guest-facing boat dimension unit',
  `waive_platform_fee` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'When 1, DockNow service fee is $0',
  `tax_rate` decimal(5,4) DEFAULT NULL COMMENT 'e.g. 0.1600 for 16% IVA',
  `tax_label` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Display label e.g. IVA',
  `slip_selection` enum('guest_required','host_assigns') NOT NULL DEFAULT 'guest_required',
  `electricity_rate_per_kwh` decimal(8,4) DEFAULT NULL COMMENT 'USD per kWh; informational / post-stay billing',
  `electricity_billing_mode` enum('none','post_stay_manual','post_stay_metered') NOT NULL DEFAULT 'none',
  `city` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `state` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `country` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `address` text COLLATE utf8mb4_unicode_ci,
  `postal_code` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `latitude` decimal(10,8) NOT NULL,
  `longitude` decimal(11,8) NOT NULL,
  `contact_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `contact_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `contact_phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `website_url` text COLLATE utf8mb4_unicode_ci,
  `cover_image_url` text COLLATE utf8mb4_unicode_ci,
  `gallery_image_urls` text COLLATE utf8mb4_unicode_ci,
  `total_slips` int(10) UNSIGNED DEFAULT '0',
  `available_slips` int(10) UNSIGNED DEFAULT '0',
  `max_boat_length_meters` decimal(8,2) DEFAULT NULL,
  `max_boat_draft_meters` decimal(8,2) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `is_featured` tinyint(1) DEFAULT '0',
  `is_directory_only` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'When 1, this marina is a public directory entry only — not registered with DockNow and cannot be booked.',
  `portal_logo_url` text COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Custom logo shown in host admin sidebar',
  `portal_accent_color` varchar(7) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Hex accent color for host portal nav highlights, e.g. #0284c7',
  `timezone` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UTC' COMMENT 'IANA tz for task due/reminder interpretation',
  `currency_code` char(3) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'USD' COMMENT 'ISO 4217 code for berth list/pricing display',
  `listing_source` enum('docknow','directory_import') NOT NULL DEFAULT 'docknow' COMMENT 'directory_import = imported public listing (e.g. Google Maps CSV)',
  `external_listing_id` varchar(128) DEFAULT NULL COMMENT 'Stable id from the import source (Google listing id); re-imports update by this',
  `google_maps_url` text DEFAULT NULL,
  `google_rating` decimal(2,1) DEFAULT NULL COMMENT 'Public Google rating at import time',
  `is_priority_prospect` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Sales priority flag from the import',
  `claim_status` enum('unclaimed','claimed') NOT NULL DEFAULT 'unclaimed' COMMENT 'claimed = a verified owner/manager was approved; bookable once setup is complete',
  `claimed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `marinas`
--

INSERT INTO `marinas` (`id`, `host_id`, `name`, `slug`, `description`, `business_type_id`, `price_per_day`, `city`, `state`, `country`, `address`, `postal_code`, `latitude`, `longitude`, `contact_name`, `contact_email`, `contact_phone`, `website_url`, `cover_image_url`, `gallery_image_urls`, `total_slips`, `available_slips`, `max_boat_length_meters`, `max_boat_draft_meters`, `is_active`, `is_featured`, `is_directory_only`, `created_at`, `updated_at`) VALUES
(10, 1, 'Golden Gate Harbor Marina', 'golden-gate-harbor-marina', 'Premium full-service marina located in the heart of San Francisco Bay. Featuring 120 slips, full fuel services, and stunning views of the Golden Gate Bridge. Perfect for both short-term visits and long-term docking.', 1, 185.00, 'San Francisco', 'California', 'United States', '2000 Marina Boulevard, San Francisco, CA', '94123', 37.80493000, -122.44177000, 'Carlos Rodriguez', 'marina.owner1@docknow.com', '+1 (415) 555-0123', 'https://goldengateharbor.com', 'https://images.unsplash.com/photo-1595347625290-46dbb99808f3?w=1200&q=80', '[\"https://images.unsplash.com/photo-1612883011498-a3fd1aab1906?w=1200&q=80\",\"https://images.unsplash.com/photo-1737224695424-3515f4c5f6a1?w=1200&q=80\"]', 15, 14, 40.00, 4.50, 1, 1, 0, '2026-02-14 05:07:02', '2026-03-27 23:34:09'),
(11, 1, 'Sunset Bay Marina', 'sunset-bay-marina', 'Affordable family-friendly marina on Florida\'s Gulf Coast. Features 80 slips, boat ramp, and beautiful sunset views. Perfect for weekend getaways and fishing trips. Clean facilities and friendly staff.', 1, 95.00, 'Tampa', 'Florida', 'United States', '4500 Westshore Drive, Tampa, FL', '33616', 27.94752000, -82.51853000, 'Sofia Martinez', 'marina.owner2@docknow.com', '+1 (813) 555-0456', 'https://sunsetbaymarina.com', 'https://images.unsplash.com/photo-1757777232107-76c00d242ba4?w=1200&q=80', '[\"https://images.unsplash.com/photo-1760183845202-4f930d820f94?w=1200&q=80\",\"https://images.unsplash.com/photo-1714581731266-17d4106deaf7?w=1200&q=80\"]', 10, 10, 25.00, 3.00, 1, 0, 0, '2026-02-14 05:07:02', '2026-03-27 23:34:09'),
(12, 1, 'Miami Beach Yacht Club', 'miami-beach-yacht-club', 'Exclusive yacht club offering world-class amenities and services for luxury vessels. Features concierge services, valet parking, premium dining, and 24/7 security. Accommodates vessels up to 80 meters.', 4, 450.00, 'Miami Beach', 'Florida', 'United States', '1 Ocean Drive, Miami Beach, FL', '33139', 25.78135000, -80.13005000, 'Juan Perez', 'marina.owner3@docknow.com', '+1 (305) 555-0789', 'https://miamibeachyc.com', 'https://images.unsplash.com/photo-1728102596381-09fa10e5d233?w=1200&q=80', '[\"https://images.unsplash.com/photo-1704468258237-26c73e3717cf?w=1200&q=80\",\"https://images.unsplash.com/photo-1761510729634-150ba7c9fca4?w=1200&q=80\"]', 6, 6, 80.00, 8.00, 1, 1, 0, '2026-02-14 05:07:02', '2026-03-27 23:34:09'),
(13, 1, 'Galveston Island Marina', 'galveston-island-marina', 'Historic marina on Galveston Island offering excellent access to Gulf fishing grounds. Features 65 slips, ice house, bait shop, and fish cleaning stations. Great for sport fishing and family boating.', 1, 125.00, 'Galveston', 'Texas', 'United States', '715 North Holiday Drive, Galveston, TX', '77550', 29.31065000, -94.79088000, 'Ana Lopez', 'marina.owner4@docknow.com', '+1 (409) 555-0321', 'https://galvestonmarina.com', 'https://images.unsplash.com/photo-1685631317999-d4da3d5ed9d4?w=1200&q=80', '[\"https://images.unsplash.com/photo-1737224695215-3edc2b9c0ccc?w=1200&q=80\",\"https://images.unsplash.com/photo-1737224695632-28fa88edf218?w=1200&q=80\"]', 9, 9, 35.00, 4.00, 1, 0, 0, '2026-02-14 05:07:02', '2026-03-27 23:34:09'),
(14, 1, 'Pacific Harbor Marina', 'pacific-harbor-marina', 'Beautiful marina in the Pacific Northwest with stunning mountain and water views. Features covered slips, excellent storm protection, and access to pristine cruising grounds. Popular with sailing enthusiasts.', 1, 145.00, 'Seattle', 'Washington', 'United States', '2601 West Marina Place, Seattle, WA', '98199', 47.64054000, -122.38946000, 'Miguel Hernandez', 'marina.owner5@docknow.com', '+1 (206) 555-0654', 'https://pacificharbor.com', 'https://images.unsplash.com/photo-1758745825613-b9d52f358d24?w=1200&q=80', '[\"https://images.unsplash.com/photo-1755937352981-ec910c0422c6?w=1200&q=80\",\"https://images.unsplash.com/photo-1737224694541-2265f4c462ea?w=1200&q=80\"]', 9, 9, 45.00, 5.00, 1, 1, 0, '2026-02-14 05:07:02', '2026-03-27 23:34:09'),
(19, 1, 'Miami Beach Marina', 'miami-beach-marina', 'Premier full-service marina located in South Beach offering luxury slips and direct Atlantic access.', 1, 250.00, 'Miami Beach', 'Florida', 'United States', '300 Alton Rd', '33139', 25.77050000, -80.13400000, 'Dockmaster', 'info@miamibeachmarina.com', '+1 305 673 6000', 'https://miamibeachmarina.com', 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=1200&q=80', '[\"https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80\", \"https://images.unsplash.com/photo-1579167728798-a1cf3d595960?w=1200&q=80\", \"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200&q=80\"]', 400, 350, 76.00, 6.00, 1, 1, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(20, 1, 'Bahia Mar Yachting Center', 'bahia-mar-yachting-center', 'Full-service yachting center on Fort Lauderdale Beach near the inlet; fuel, repair, and concierge services.', 1, 200.00, 'Fort Lauderdale', 'Florida', 'United States', '801 Seabreeze Blvd', '33316', 26.12180000, -80.10110000, 'Dockmaster', 'info@bahiamarfl.com', '+1 954 467 3275', 'https://bahiamar.com', 'https://images.unsplash.com/photo-1605281317010-fe5ffe798166?w=1200&q=80', '[\"https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1200&q=80\", \"https://images.unsplash.com/photo-1566737236500-c8ac43014a8e?w=1200&q=80\", \"https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&q=80\"]', 300, 260, 80.00, 5.50, 1, 1, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(21, 1, 'Marina del Rey Harbor', 'marina-del-rey-harbor', 'Large protected marina with a mix of pleasure craft and charter services close to LA attractions.', 1, 200.00, 'Marina del Rey', 'California', 'United States', '13755 Fiji Way', '90292', 33.98030000, -118.45080000, 'Dockmaster', 'info@marinadelrey.com', '+1 310 305 9545', 'https://marinadelrey.com', 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?w=1200&q=80', '[\"https://images.unsplash.com/photo-1519046904884-53103b34b206?w=1200&q=80\", \"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200&q=80\", \"https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&q=80\"]', 520, 480, 60.00, 5.00, 1, 1, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(22, 1, 'Safe Harbor Sunroad Marina', 'safe-harbor-sunroad-marina', 'Modern marina in San Diego Bay with premium facilities and yacht services.', 1, 180.00, 'San Diego', 'California', 'United States', '955 Harbor Island Dr', '92101', 32.72940000, -117.19370000, 'Dockmaster', 'info@sunroadmarina.com', '+1 619 291 0915', 'https://www.sunroadmarina.com', 'https://images.unsplash.com/photo-1587874522487-fe10e954d035?w=1200&q=80', '[\"https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80\", \"https://images.unsplash.com/photo-1602702832064-c42b4a6efd97?w=1200&q=80\", \"https://images.unsplash.com/photo-1566737236500-c8ac43014a8e?w=1200&q=80\"]', 525, 470, 61.00, 5.50, 1, 1, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(23, 1, 'Newport Harbor Marina', 'newport-harbor-marina', 'Popular Southern California marina with easy ocean access and yacht services.', 1, 190.00, 'Newport Beach', 'California', 'United States', '1600 W Balboa Blvd', '92661', 33.60800000, -117.92960000, 'Dockmaster', 'info@newportharbor.com', '+1 949 673 6416', 'https://newportharbor.org', 'https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=1200&q=80', '[\"https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1200&q=80\", \"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200&q=80\", \"https://images.unsplash.com/photo-1605281317010-fe5ffe798166?w=1200&q=80\"]', 600, 540, 70.00, 6.00, 1, 1, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(24, 1, 'Pier 25 Marina', 'pier-25-marina', 'Small but busy Manhattan marina on the Hudson River with city access and charter services.', 1, 160.00, 'New York', 'New York', 'United States', 'West St & N Moore St', '10013', 40.71880000, -74.01310000, 'Dockmaster', 'info@pier25marina.com', '+1 212 555 0100', 'https://example-pier25.com', 'https://images.unsplash.com/photo-1534430480872-3498386e7856?w=1200&q=80', '[\"https://images.unsplash.com/photo-1490127252417-7c393f993ee4?w=1200&q=80\", \"https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1200&q=80\", \"https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80\"]', 120, 100, 40.00, 4.50, 1, 0, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(25, 1, 'Safe Harbor St. Pete Marina', 'safe-harbor-st-pete-marina', 'Protected marina near downtown St. Petersburg with full amenities and nearby restaurants.', 1, 140.00, 'St. Petersburg', 'Florida', 'United States', '6700 34th St N', '33710', 27.76260000, -82.69950000, 'Dockmaster', 'info@stpetemarina.com', '+1 727 555 0123', 'https://safeharbor.com', 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80', '[\"https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=1200&q=80\", \"https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&q=80\", \"https://images.unsplash.com/photo-1566737236500-c8ac43014a8e?w=1200&q=80\"]', 420, 380, 50.00, 4.00, 1, 0, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(26, 1, 'Charleston Harbor Marina', 'charleston-harbor-marina', 'Historic Charleston marina with resort access and full service for cruising yachts.', 1, 160.00, 'Charleston', 'South Carolina', 'United States', '20 Patriots Point Rd', '29464', 32.78730000, -79.87650000, 'Dockmaster', 'info@charlestonmarina.com', '+1 843 555 0145', 'https://charlestonharbor.com', 'https://images.unsplash.com/photo-1467346963849-5c8014a66da9?w=1200&q=80', '[\"https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80\", \"https://images.unsplash.com/photo-1605281317010-fe5ffe798166?w=1200&q=80\", \"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200&q=80\"]', 260, 230, 50.00, 4.50, 1, 0, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(27, 1, 'Newport Harbor Marina', 'newport-harbor-ri', 'Classic New England marina with close access to Newport waterfront and sailing clubs.', 1, 170.00, 'Newport', 'Rhode Island', 'United States', '20 Long Wharf', '02840', 41.49010000, -71.31280000, 'Dockmaster', 'info@newportmarina.com', '+1 401 555 0199', 'https://newportharbor.com', 'https://images.unsplash.com/photo-1526934709557-35f3777499c4?w=1200&q=80', '[\"https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&q=80\", \"https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1200&q=80\", \"https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=1200&q=80\"]', 240, 210, 55.00, 4.50, 1, 0, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(28, 1, 'Portland Harbor Marina', 'portland-harbor-marina', 'Regional marina with fishing charters and access to the Gulf of Maine.', 1, 130.00, 'Portland', 'Maine', 'United States', '1 Long Wharf', '04101', 43.65910000, -70.25680000, 'Dockmaster', 'info@portlandmarina.com', '+1 207 555 0111', 'https://portlandharbor.com', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80', '[\"https://images.unsplash.com/photo-1526934709557-35f3777499c4?w=1200&q=80\", \"https://images.unsplash.com/photo-1467346963849-5c8014a66da9?w=1200&q=80\", \"https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80\"]', 180, 160, 25.00, 3.50, 1, 0, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(29, 1, 'IGY Marina Cabo San Lucas', 'igy-marina-cabo-san-lucas', 'Iconic world-class marina in Baja California Sur serving sportfishing fleets and superyachts.', 1, 220.00, 'Cabo San Lucas', 'Baja California Sur', 'Mexico', 'Lote A-18 de la Dársena, Centro', '23450', 22.88390000, -109.90370000, 'Dockmaster', 'info.cabo@igymarinas.com', '+52 624 173 9130', 'https://www.igymarinas.com', 'https://images.unsplash.com/photo-1527734055665-8def83921139?w=1200&q=80', '[\"https://images.unsplash.com/photo-1580846629083-02669741360a?w=1200&q=80\",\"https://images.unsplash.com/photo-1562095241-8c6714fd4178?w=1200&q=80\",\"https://images.unsplash.com/photo-1530302963980-93a46dc0cbde?w=1200&q=80\",\"https://images.unsplash.com/photo-1516291251364-8e3c644a43aa?w=1200&q=80\"]', 3, 3, 91.00, 6.50, 1, 1, 0, '2026-03-02 01:43:07', '2026-07-14 22:34:18'),
(30, 4006, 'Marina Vallarta', 'marina-vallarta', 'Marina Vallarta (operated by Bay View Grand) is a prime-location marina in the heart of Puerto Vallarta, Jalisco — the premier marina on Banderas Bay. The facility offers about 354 slips for vessels up to approximately 160 ft, with pump-out, shore power, potable water, oil disposal, dry dock, regional Wi‑Fi, and a fuel station at the entrance channel. Hotels, restaurants, and bars are on-site; the international airport is about 3 minutes away and downtown Puerto Vallarta about 10 minutes. Harbor Master: Lic. Pablo Fernández G. VHF 16/18. Bookable DockNow inventory currently lists transient slips for online reservation.', 1, 228.00, 'Puerto Vallarta', 'Jalisco', 'Mexico', 'Paseo de la Marina S/N Interior #3, Col. Marina Vallarta', '48335', 20.65438300, -105.24554700, 'Lic. Pablo Fernández G.', 'info@marinavallarta.com.mx', '+52 322 221 0275', 'https://www.marina-vallarta.com.mx', 'https://www.docknow.com/marinas/marina-vallarta/cover.jpg', '[\"https://www.docknow.com/marinas/marina-vallarta/channel.jpg\", \"https://www.docknow.com/marinas/marina-vallarta/harbor-master.jpg\", \"https://www.docknow.com/marinas/marina-vallarta/entrance.jpg\", \"https://www.docknow.com/marinas/marina-vallarta/grounds.jpg\", \"https://www.docknow.com/marinas/marina-vallarta/docks.jpg\"]', 90, 90, 48.80, 4.00, 1, 1, 0, '2026-03-02 01:43:07', '2026-09-17 02:20:00'),
(31, 1, 'Marina El Cid Mazatlán', 'marina-el-cid-mazatlan', 'Resort marina adjacent to El Cid properties with charter services and leisure slips.', 1, 140.00, 'Mazatlán', 'Sinaloa', 'Mexico', 'Av. Camarón Sábalo 123', '82110', 23.24480000, -106.41110000, 'Dockmaster', 'info@marinaelcid.com.mx', '+52 669 123 4567', 'https://marinaelcid.com.mx', 'https://www.docknow.com/marinas/el-cid-mazatlan/cover.jpg', '[\"https://www.docknow.com/marinas/el-cid-mazatlan/channel.jpg\", \"https://www.docknow.com/marinas/el-cid-mazatlan/harbor-master.jpg\", \"https://www.docknow.com/marinas/el-cid-mazatlan/entrance.jpg\", \"https://www.docknow.com/marinas/el-cid-mazatlan/grounds.jpg\", \"https://www.docknow.com/marinas/el-cid-mazatlan/docks.jpg\"]', 220, 200, 40.00, 4.00, 1, 0, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(32, 1, 'Miami Harbor Club', 'miami-harbor-club', 'Central Miami marina with a mix of private slips and transient dockage.', 1, 170.00, 'Miami', 'Florida', 'United States', '100 Biscayne Blvd', '33132', 25.77650000, -80.18930000, 'Dockmaster', 'info@miamiharborclub.com', '+1 305 555 0178', 'https://example-miami-harbor.com', 'https://images.unsplash.com/photo-1569974498991-d3c12a504f95?w=1200&q=80', '[\"https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=1200&q=80\", \"https://images.unsplash.com/photo-1605281317010-fe5ffe798166?w=1200&q=80\", \"https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1200&q=80\"]', 280, 240, 60.00, 5.00, 1, 0, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(33, 1, 'Key West Harbor Marina', 'key-west-harbor-marina', 'Strategic marina near Key West with charter, fishing and tourist services.', 1, 220.00, 'Key West', 'Florida', 'United States', '700 Front St', '33040', 24.55510000, -81.78260000, 'Dockmaster', 'info@keywestmarina.com', '+1 305 555 0133', 'https://keywestharbor.com', 'https://images.unsplash.com/photo-1547036967-23d11aacaee0?w=1200&q=80', '[\"https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80\", \"https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&q=80\", \"https://images.unsplash.com/photo-1504701954957-2010ec3bcec1?w=1200&q=80\"]', 200, 160, 30.00, 3.00, 1, 0, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(34, 1, 'Marina Bay Yacht Harbor', 'marina-bay-yacht-harbor', 'Marina near San Francisco Bay serving local boaters and transient yachts.', 1, 180.00, 'San Francisco', 'California', 'United States', 'Pier 9', '94111', 37.79100000, -122.39260000, 'Dockmaster', 'info@marinabay.com', '+1 415 555 0140', 'https://example-marina-sf.com', 'https://images.unsplash.com/photo-1514924013411-cbf25faa35bb?w=1200&q=80', '[\"https://images.unsplash.com/photo-1602702832064-c42b4a6efd97?w=1200&q=80\", \"https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=1200&q=80\", \"https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1200&q=80\"]', 320, 280, 60.00, 5.50, 1, 0, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(35, 1, 'Galveston Yacht Basin', 'galveston-yacht-basin', 'Protected Texas Gulf marina serving the Houston/Galveston boating community.', 1, 110.00, 'Galveston', 'Texas', 'United States', '300 Seawolf Park Blvd', '77550', 29.28100000, -94.81600000, 'Dockmaster', 'info@galvestonyachtbasin.com', '+1 409 555 0150', 'https://galvestonyachtbasin.com', 'https://images.unsplash.com/photo-1518684079-3c830dcef090?w=1200&q=80', '[\"https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80\", \"https://images.unsplash.com/photo-1566737236500-c8ac43014a8e?w=1200&q=80\", \"https://images.unsplash.com/photo-1502680390469-be75c86b636f?w=1200&q=80\"]', 260, 230, 40.00, 3.50, 1, 0, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(36, 1, 'Chicago Harbor Marina', 'chicago-harbor-marina', 'Busy urban marina on Lake Michigan with city access and charter services.', 1, 150.00, 'Chicago', 'Illinois', 'United States', '1400 S Lake Shore Dr', '60605', 41.86760000, -87.60680000, 'Dockmaster', 'info@chicagoharbor.com', '+1 312 555 0162', 'https://chicagoharbor.com', 'https://images.unsplash.com/photo-1490127252417-7c393f993ee4?w=1200&q=80', '[\"https://images.unsplash.com/photo-1534430480872-3498386e7856?w=1200&q=80\", \"https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1200&q=80\", \"https://images.unsplash.com/photo-1605281317010-fe5ffe798166?w=1200&q=80\"]', 400, 360, 45.00, 4.00, 1, 0, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(37, 1, 'Dana Point Marina', 'dana-point-marina', 'Dana Point marina — gateway to Southern California coast and whale watching excursions.', 1, 160.00, 'Dana Point', 'California', 'United States', '34399 Golden Lantern St', '92629', 33.46700000, -117.69810000, 'Dockmaster', 'info@danapointmarina.com', '+1 949 496 6135', 'https://danapointmarina.com', 'https://images.unsplash.com/photo-1602702832064-c42b4a6efd97?w=1200&q=80', '[\"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200&q=80\", \"https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=1200&q=80\", \"https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=1200&q=80\"]', 700, 650, 80.00, 6.00, 1, 1, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(38, 1, 'Annapolis Harbor Marina', 'annapolis-harbor-marina', 'Historic Chesapeake marina near downtown Annapolis and sailing facilities.', 1, 150.00, 'Annapolis', 'Maryland', 'United States', '80 Compromise St', '21401', 38.97840000, -76.49220000, 'Dockmaster', 'info@annapolismarina.com', '+1 410 555 0188', 'https://annapolismarina.com', 'https://images.unsplash.com/photo-1519642918688-7e43b19245d8?w=1200&q=80', '[\"https://images.unsplash.com/photo-1526934709557-35f3777499c4?w=1200&q=80\", \"https://images.unsplash.com/photo-1467346963849-5c8014a66da9?w=1200&q=80\", \"https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80\"]', 300, 270, 40.00, 4.50, 1, 0, 1, '2026-03-02 01:43:07', '2026-03-02 02:04:45'),
(39, 1, 'Marina El Coral Ensenada', 'marina-el-coral-ensenada', 'Hotel Coral & Marina (Marina Coral) is a full-service oceanfront marina in Ensenada, Baja California, on Todos Santos Bay. About 350 concrete slips from 30–65 ft plus end ties to 109 ft, in a reinforced, breakwater-protected basin. 30/50A shore power, potable water, cable TV, free WiFi, electronic dock access, and 24/7 dock security with cameras. The only fuel dock in Ensenada with filtered diesel and gasoline, plus free pump-out at the fuel dock. Complimentary shuttle from docks to the hotel. Dockmaster on VHF 71. Guests have access to Hotel Coral restaurants (including Marina Grill), spa, pools, and fitness center. Address: Km. 103 Carretera Tijuana–Ensenada No. 3421, Zona Playitas, CP 22860. Entrance about 31°51.643′N 116°40.606′W. Marina: +52 646 175 0050 · US/CAN toll-free 1-866-302-0066.', 1, 140.00, 'Ensenada', 'Baja California', 'Mexico', 'Km. 103 Carretera Tijuana-Ensenada No. 3421, Zona Playitas', '22860', 31.86071667, -116.67676111, 'Marina Office', 'marina@hotelcoral.com', '+52 646 175 0050', 'https://www.hotelcoral.com/our-marina', 'https://www.docknow.com/marinas/el-coral-ensenada/cover.jpg', '[\"https://www.docknow.com/marinas/el-coral-ensenada/channel.jpg\", \"https://www.docknow.com/marinas/el-coral-ensenada/harbor-master.jpg\", \"https://www.docknow.com/marinas/el-coral-ensenada/entrance.jpg\", \"https://www.docknow.com/marinas/el-coral-ensenada/grounds.jpg\", \"https://www.docknow.com/marinas/el-coral-ensenada/docks.jpg\"]', 125, 125, 40.90, 3.00, 1, 1, 0, '2026-09-03 16:12:00', '2026-09-03 16:12:00'),
(8011, 1, 'Marina Club Topolobampo', 'marina-topolobampo', 'Marina Club Topolobampo is a private yacht club founded in 1992 in the Port of Topolobampo, about 23 km from Los Mochis in northern Sinaloa, Mexico. Recreational marina facilities with tours and water activities on the Sea of Cortez. Contact: (668) 862-0940. Website: https://marinaclubtopolobampo.com/', 1, 880.00, 'Topolobampo', 'Sinaloa', 'Mexico', 'Calle Eje 3, Puerto de Topolobampo', '81370', 25.59794410, -109.06011840, 'Alex Gomez', 'axgoomez@gmail.com', '+52 668 862 0940', 'https://marinaclubtopolobampo.com/', 'https://www.docknow.com/marinas/topolobampo/cover.jpg', '[\"https://www.docknow.com/marinas/topolobampo/channel.jpg\", \"https://www.docknow.com/marinas/topolobampo/harbor-master.jpg\", \"https://www.docknow.com/marinas/topolobampo/entrance.jpg\", \"https://www.docknow.com/marinas/topolobampo/grounds.jpg\", \"https://www.docknow.com/marinas/topolobampo/docks.jpg\"]', 32, 32, 18.29, 4.00, 1, 1, 0, '2026-10-06 16:30:00', '2026-10-06 16:30:00');

-- --------------------------------------------------------

--
-- Table structure for table `marina_amenities`
--

CREATE TABLE `marina_amenities` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `amenity_id` int(10) UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `marina_amenities`
--

INSERT INTO `marina_amenities` (`id`, `marina_id`, `amenity_id`, `created_at`) VALUES
(135, 10, 1, '2026-02-14 05:07:02'),
(136, 10, 2, '2026-02-14 05:07:02'),
(137, 10, 3, '2026-02-14 05:07:02'),
(138, 10, 4, '2026-02-14 05:07:02'),
(139, 10, 5, '2026-02-14 05:07:02'),
(140, 10, 6, '2026-02-14 05:07:02'),
(141, 10, 7, '2026-02-14 05:07:02'),
(142, 10, 8, '2026-02-14 05:07:02'),
(143, 10, 9, '2026-02-14 05:07:02'),
(144, 10, 10, '2026-02-14 05:07:02'),
(145, 11, 1, '2026-02-14 05:07:02'),
(146, 11, 2, '2026-02-14 05:07:02'),
(147, 11, 3, '2026-02-14 05:07:02'),
(148, 11, 4, '2026-02-14 05:07:02'),
(149, 11, 5, '2026-02-14 05:07:02'),
(150, 11, 6, '2026-02-14 05:07:02'),
(151, 11, 10, '2026-02-14 05:07:02'),
(152, 12, 1, '2026-02-14 05:07:02'),
(153, 12, 2, '2026-02-14 05:07:02'),
(154, 12, 3, '2026-02-14 05:07:02'),
(155, 12, 4, '2026-02-14 05:07:02'),
(156, 12, 5, '2026-02-14 05:07:02'),
(157, 12, 6, '2026-02-14 05:07:02'),
(158, 12, 7, '2026-02-14 05:07:02'),
(159, 12, 8, '2026-02-14 05:07:02'),
(160, 12, 9, '2026-02-14 05:07:02'),
(161, 12, 10, '2026-02-14 05:07:02'),
(162, 13, 1, '2026-02-14 05:07:02'),
(163, 13, 2, '2026-02-14 05:07:02'),
(164, 13, 4, '2026-02-14 05:07:02'),
(165, 13, 5, '2026-02-14 05:07:02'),
(166, 13, 6, '2026-02-14 05:07:02'),
(167, 13, 10, '2026-02-14 05:07:02'),
(168, 14, 1, '2026-02-14 05:07:02'),
(169, 14, 2, '2026-02-14 05:07:02'),
(170, 14, 3, '2026-02-14 05:07:02'),
(171, 14, 4, '2026-02-14 05:07:02'),
(172, 14, 5, '2026-02-14 05:07:02'),
(173, 14, 6, '2026-02-14 05:07:02'),
(174, 14, 7, '2026-02-14 05:07:02'),
(175, 14, 9, '2026-02-14 05:07:02'),
(176, 14, 10, '2026-02-14 05:07:02'),
(201, 19, 1, '2026-03-02 01:43:07'),
(202, 19, 2, '2026-03-02 01:43:07'),
(203, 19, 3, '2026-03-02 01:43:07'),
(204, 19, 4, '2026-03-02 01:43:07'),
(205, 19, 5, '2026-03-02 01:43:07'),
(206, 19, 6, '2026-03-02 01:43:07'),
(207, 19, 7, '2026-03-02 01:43:07'),
(208, 19, 8, '2026-03-02 01:43:07'),
(209, 19, 9, '2026-03-02 01:43:07'),
(210, 19, 10, '2026-03-02 01:43:07'),
(211, 20, 1, '2026-03-02 01:43:07'),
(212, 20, 2, '2026-03-02 01:43:07'),
(213, 20, 3, '2026-03-02 01:43:07'),
(214, 20, 4, '2026-03-02 01:43:07'),
(215, 20, 5, '2026-03-02 01:43:07'),
(216, 20, 6, '2026-03-02 01:43:07'),
(217, 20, 7, '2026-03-02 01:43:07'),
(218, 20, 8, '2026-03-02 01:43:07'),
(219, 20, 10, '2026-03-02 01:43:07'),
(220, 21, 1, '2026-03-02 01:43:07'),
(221, 21, 2, '2026-03-02 01:43:07'),
(222, 21, 3, '2026-03-02 01:43:07'),
(223, 21, 4, '2026-03-02 01:43:07'),
(224, 21, 5, '2026-03-02 01:43:07'),
(225, 21, 6, '2026-03-02 01:43:07'),
(226, 21, 7, '2026-03-02 01:43:07'),
(227, 21, 8, '2026-03-02 01:43:07'),
(228, 21, 10, '2026-03-02 01:43:07'),
(229, 22, 1, '2026-03-02 01:43:07'),
(230, 22, 2, '2026-03-02 01:43:07'),
(231, 22, 3, '2026-03-02 01:43:07'),
(232, 22, 4, '2026-03-02 01:43:07'),
(233, 22, 5, '2026-03-02 01:43:07'),
(234, 22, 6, '2026-03-02 01:43:07'),
(235, 22, 7, '2026-03-02 01:43:07'),
(236, 22, 8, '2026-03-02 01:43:07'),
(237, 22, 10, '2026-03-02 01:43:07'),
(238, 23, 1, '2026-03-02 01:43:07'),
(239, 23, 2, '2026-03-02 01:43:07'),
(240, 23, 3, '2026-03-02 01:43:07'),
(241, 23, 4, '2026-03-02 01:43:07'),
(242, 23, 5, '2026-03-02 01:43:07'),
(243, 23, 6, '2026-03-02 01:43:07'),
(244, 23, 7, '2026-03-02 01:43:07'),
(245, 23, 8, '2026-03-02 01:43:07'),
(246, 23, 10, '2026-03-02 01:43:07'),
(247, 24, 2, '2026-03-02 01:43:07'),
(248, 24, 3, '2026-03-02 01:43:07'),
(249, 24, 5, '2026-03-02 01:43:07'),
(250, 24, 10, '2026-03-02 01:43:07'),
(251, 25, 1, '2026-03-02 01:43:07'),
(252, 25, 2, '2026-03-02 01:43:07'),
(253, 25, 3, '2026-03-02 01:43:07'),
(254, 25, 5, '2026-03-02 01:43:07'),
(255, 25, 6, '2026-03-02 01:43:07'),
(256, 25, 7, '2026-03-02 01:43:07'),
(257, 25, 10, '2026-03-02 01:43:07'),
(258, 26, 1, '2026-03-02 01:43:07'),
(259, 26, 2, '2026-03-02 01:43:07'),
(260, 26, 3, '2026-03-02 01:43:07'),
(261, 26, 4, '2026-03-02 01:43:07'),
(262, 26, 5, '2026-03-02 01:43:07'),
(263, 26, 6, '2026-03-02 01:43:07'),
(264, 26, 8, '2026-03-02 01:43:07'),
(265, 26, 10, '2026-03-02 01:43:07'),
(266, 27, 2, '2026-03-02 01:43:07'),
(267, 27, 3, '2026-03-02 01:43:07'),
(268, 27, 5, '2026-03-02 01:43:07'),
(269, 27, 6, '2026-03-02 01:43:07'),
(270, 27, 10, '2026-03-02 01:43:07'),
(271, 28, 2, '2026-03-02 01:43:07'),
(272, 28, 3, '2026-03-02 01:43:07'),
(273, 28, 5, '2026-03-02 01:43:07'),
(274, 28, 10, '2026-03-02 01:43:07'),
(275, 29, 1, '2026-03-02 01:43:07'),
(276, 29, 2, '2026-03-02 01:43:07'),
(277, 29, 3, '2026-03-02 01:43:07'),
(278, 29, 4, '2026-03-02 01:43:07'),
(279, 29, 5, '2026-03-02 01:43:07'),
(280, 29, 6, '2026-03-02 01:43:07'),
(281, 29, 7, '2026-03-02 01:43:07'),
(282, 29, 8, '2026-03-02 01:43:07'),
(283, 29, 9, '2026-03-02 01:43:07'),
(284, 29, 10, '2026-03-02 01:43:07'),
(285, 30, 1, '2026-03-02 01:43:07'),
(286, 30, 2, '2026-03-02 01:43:07'),
(287, 30, 3, '2026-03-02 01:43:07'),
(288, 30, 4, '2026-03-02 01:43:07'),
(289, 30, 5, '2026-03-02 01:43:07'),
(290, 30, 6, '2026-03-02 01:43:07'),
(291, 30, 7, '2026-03-02 01:43:07'),
(292, 30, 8, '2026-03-02 01:43:07'),
(293, 30, 10, '2026-03-02 01:43:07'),
(294, 31, 1, '2026-03-02 01:43:07'),
(295, 31, 2, '2026-03-02 01:43:07'),
(296, 31, 3, '2026-03-02 01:43:07'),
(297, 31, 4, '2026-03-02 01:43:07'),
(298, 31, 5, '2026-03-02 01:43:07'),
(299, 31, 6, '2026-03-02 01:43:07'),
(300, 31, 8, '2026-03-02 01:43:07'),
(301, 31, 10, '2026-03-02 01:43:07'),
(302, 32, 1, '2026-03-02 01:43:07'),
(303, 32, 2, '2026-03-02 01:43:07'),
(304, 32, 3, '2026-03-02 01:43:07'),
(305, 32, 10, '2026-03-02 01:43:07'),
(306, 33, 1, '2026-03-02 01:43:07'),
(307, 33, 2, '2026-03-02 01:43:07'),
(308, 33, 3, '2026-03-02 01:43:07'),
(309, 33, 4, '2026-03-02 01:43:07'),
(310, 33, 5, '2026-03-02 01:43:07'),
(311, 33, 8, '2026-03-02 01:43:07'),
(312, 33, 10, '2026-03-02 01:43:07'),
(313, 34, 1, '2026-03-02 01:43:07'),
(314, 34, 2, '2026-03-02 01:43:07'),
(315, 34, 3, '2026-03-02 01:43:07'),
(316, 34, 5, '2026-03-02 01:43:07'),
(317, 34, 7, '2026-03-02 01:43:07'),
(318, 34, 10, '2026-03-02 01:43:07'),
(319, 35, 1, '2026-03-02 01:43:07'),
(320, 35, 2, '2026-03-02 01:43:07'),
(321, 35, 4, '2026-03-02 01:43:07'),
(322, 35, 5, '2026-03-02 01:43:07'),
(323, 35, 10, '2026-03-02 01:43:07'),
(324, 36, 2, '2026-03-02 01:43:07'),
(325, 36, 3, '2026-03-02 01:43:07'),
(326, 36, 5, '2026-03-02 01:43:07'),
(327, 36, 10, '2026-03-02 01:43:07'),
(328, 37, 1, '2026-03-02 01:43:07'),
(329, 37, 2, '2026-03-02 01:43:07'),
(330, 37, 3, '2026-03-02 01:43:07'),
(331, 37, 4, '2026-03-02 01:43:07'),
(332, 37, 5, '2026-03-02 01:43:07'),
(333, 37, 6, '2026-03-02 01:43:07'),
(334, 37, 7, '2026-03-02 01:43:07'),
(335, 37, 8, '2026-03-02 01:43:07'),
(336, 37, 10, '2026-03-02 01:43:07'),
(337, 38, 1, '2026-03-02 01:43:07'),
(338, 38, 2, '2026-03-02 01:43:07'),
(339, 38, 3, '2026-03-02 01:43:07'),
(340, 38, 5, '2026-03-02 01:43:07'),
(341, 38, 6, '2026-03-02 01:43:07'),
(342, 38, 7, '2026-03-02 01:43:07'),
(343, 38, 10, '2026-03-02 01:43:07'),
(344, 39, 1, '2026-09-03 16:12:00'),
(345, 39, 2, '2026-09-03 16:12:00'),
(346, 39, 3, '2026-09-03 16:12:00'),
(347, 39, 4, '2026-09-03 16:12:00'),
(348, 39, 5, '2026-09-03 16:12:00'),
(349, 39, 6, '2026-09-03 16:12:00'),
(350, 39, 7, '2026-09-03 16:12:00'),
(351, 39, 8, '2026-09-03 16:12:00'),
(352, 39, 9, '2026-09-03 16:12:00'),
(353, 39, 10, '2026-09-03 16:12:00');

-- --------------------------------------------------------

--
-- Table structure for table `marina_business_types`
--

CREATE TABLE `marina_business_types` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `is_active` tinyint(1) DEFAULT '1',
  `name_es` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description_es` text COLLATE utf8mb4_unicode_ci
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `marina_business_types`
--

INSERT INTO `marina_business_types` (`id`, `name`, `slug`, `description`, `is_active`) VALUES
(1, 'Full Service Marina', 'full-service-marina', 'Complete marina with wet slips, fuel, and full amenities', 1),
(2, 'Dry Storage Marina', 'dry-storage-marina', 'Marina specializing in dry boat storage', 1),
(3, 'Private Port', 'private-port', 'Private docking facility', 1),
(4, 'Yacht Club', 'yacht-club', 'Private club with marina facilities', 1),
(5, 'Harbor', 'harbor', 'Protected body of water with moorings and anchorages. Includes coves as sub-locations within or near the harbor (e.g. Catalina Island harbors and coves with rentable moorings).', 1);

-- --------------------------------------------------------

--
-- Table structure for table `marina_features`
--

CREATE TABLE `marina_features` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `has_fuel_dock` tinyint(1) DEFAULT '0',
  `has_pump_out` tinyint(1) DEFAULT '0',
  `has_haul_out` tinyint(1) DEFAULT '0',
  `has_boat_ramp` tinyint(1) DEFAULT '0',
  `has_dry_storage` tinyint(1) DEFAULT '0',
  `has_live_aboard` tinyint(1) DEFAULT '0',
  `max_haul_out_weight_tons` decimal(10,2) DEFAULT NULL,
  `accepts_transients` tinyint(1) DEFAULT '1',
  `accepts_megayachts` tinyint(1) DEFAULT '0',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `marina_features`
--

INSERT INTO `marina_features` (`id`, `marina_id`, `has_fuel_dock`, `has_pump_out`, `has_haul_out`, `has_boat_ramp`, `has_dry_storage`, `has_live_aboard`, `max_haul_out_weight_tons`, `accepts_transients`, `accepts_megayachts`, `updated_at`) VALUES
(16, 10, 1, 1, 1, 0, 1, 1, 50.00, 1, 1, '2026-02-14 05:07:02'),
(17, 11, 1, 1, 0, 1, 0, 0, NULL, 1, 0, '2026-02-14 05:07:02'),
(18, 12, 1, 1, 1, 0, 0, 1, 200.00, 1, 1, '2026-02-14 05:07:02'),
(19, 13, 1, 1, 0, 1, 1, 0, NULL, 1, 0, '2026-02-14 05:07:02'),
(20, 14, 1, 1, 1, 0, 0, 1, 75.00, 1, 0, '2026-02-14 05:07:02'),
(25, 19, 1, 1, 1, 0, 0, 1, NULL, 1, 1, '2026-03-02 01:43:07'),
(26, 20, 1, 1, 1, 0, 0, 1, NULL, 1, 1, '2026-03-02 01:43:07'),
(27, 21, 1, 1, 1, 0, 1, 1, NULL, 1, 1, '2026-03-02 01:43:07'),
(28, 22, 1, 1, 1, 0, 1, 1, NULL, 1, 1, '2026-03-02 01:43:07'),
(29, 23, 1, 1, 1, 0, 1, 1, NULL, 1, 1, '2026-03-02 01:43:07'),
(30, 24, 0, 1, 0, 0, 0, 0, NULL, 1, 0, '2026-03-02 01:43:07'),
(31, 25, 1, 1, 0, 1, 0, 1, NULL, 1, 0, '2026-03-02 01:43:07'),
(32, 26, 1, 1, 0, 1, 0, 1, NULL, 1, 0, '2026-03-02 01:43:07'),
(33, 27, 0, 1, 0, 0, 0, 0, NULL, 1, 0, '2026-03-02 01:43:07'),
(34, 28, 0, 1, 0, 0, 0, 0, NULL, 1, 0, '2026-03-02 01:43:07'),
(35, 29, 1, 1, 1, 0, 1, 1, NULL, 1, 1, '2026-03-02 01:43:07'),
(36, 30, 1, 1, 0, 1, 1, 1, NULL, 1, 0, '2026-03-02 01:43:07'),
(37, 31, 1, 1, 0, 1, 1, 1, NULL, 1, 0, '2026-03-02 01:43:07'),
(38, 32, 1, 1, 0, 0, 0, 0, NULL, 1, 0, '2026-03-02 01:43:07'),
(39, 33, 1, 1, 0, 0, 0, 0, NULL, 1, 0, '2026-03-02 01:43:07'),
(40, 34, 1, 1, 0, 0, 1, 0, NULL, 1, 1, '2026-03-02 01:43:07'),
(41, 35, 1, 1, 0, 1, 0, 0, NULL, 1, 0, '2026-03-02 01:43:07'),
(42, 36, 0, 1, 0, 0, 0, 0, NULL, 1, 0, '2026-03-02 01:43:07'),
(43, 37, 1, 1, 1, 0, 1, 1, NULL, 1, 1, '2026-03-02 01:43:07'),
(44, 38, 1, 1, 0, 1, 0, 1, NULL, 1, 0, '2026-03-02 01:43:07'),
(45, 39, 1, 1, 0, 1, 1, 1, NULL, 1, 0, '2026-09-03 16:12:00');

-- --------------------------------------------------------

--
-- Table structure for table `marina_hosts`
--

CREATE TABLE `marina_hosts` (
  `host_id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `role` enum('primary','manager','staff') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'manager',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Junction table: which hosts manage which marinas (many-to-many)';

--
-- Dumping data for table `marina_hosts`
--

INSERT INTO `marina_hosts` (`host_id`, `marina_id`, `role`, `created_at`) VALUES
(1, 10, 'primary', '2026-03-04 21:35:12'),
(1, 11, 'primary', '2026-03-04 21:35:12'),
(1, 12, 'primary', '2026-03-04 21:35:12'),
(1, 13, 'primary', '2026-03-04 21:35:12'),
(1, 14, 'primary', '2026-03-04 21:35:12'),
(1, 19, 'primary', '2026-03-04 21:35:12'),
(1, 20, 'primary', '2026-03-04 21:35:12'),
(1, 21, 'primary', '2026-03-04 21:35:12'),
(1, 22, 'primary', '2026-03-04 21:35:12'),
(1, 23, 'primary', '2026-03-04 21:35:12'),
(1, 24, 'primary', '2026-03-04 21:35:12'),
(1, 25, 'primary', '2026-03-04 21:35:12'),
(1, 26, 'primary', '2026-03-04 21:35:12'),
(1, 27, 'primary', '2026-03-04 21:35:12'),
(1, 28, 'primary', '2026-03-04 21:35:12'),
(1, 29, 'primary', '2026-03-04 21:35:12'),
(1, 30, 'primary', '2026-03-04 21:35:12'),
(1, 31, 'primary', '2026-03-04 21:35:12'),
(1, 32, 'primary', '2026-03-04 21:35:12'),
(1, 33, 'primary', '2026-03-04 21:35:12'),
(1, 34, 'primary', '2026-03-04 21:35:12'),
(1, 35, 'primary', '2026-03-04 21:35:12'),
(1, 36, 'primary', '2026-03-04 21:35:12'),
(1, 37, 'primary', '2026-03-04 21:35:12'),
(1, 38, 'primary', '2026-03-04 21:35:12'),
(12, 10, 'primary', '2026-03-04 21:42:55'),
(12, 11, 'primary', '2026-03-04 21:42:55'),
(12, 12, 'primary', '2026-03-04 21:42:55'),
(12, 13, 'primary', '2026-03-04 21:42:55'),
(12, 14, 'primary', '2026-03-04 21:42:55'),
(12, 19, 'primary', '2026-03-04 21:42:55'),
(12, 20, 'primary', '2026-03-04 21:42:55'),
(12, 21, 'primary', '2026-03-04 21:42:55'),
(12, 22, 'primary', '2026-03-04 21:42:55'),
(12, 23, 'primary', '2026-03-04 21:42:55'),
(12, 24, 'primary', '2026-03-04 21:42:55'),
(12, 25, 'primary', '2026-03-04 21:42:55'),
(12, 26, 'primary', '2026-03-04 21:42:55'),
(12, 27, 'primary', '2026-03-04 21:42:55'),
(12, 28, 'primary', '2026-03-04 21:42:55'),
(12, 29, 'primary', '2026-03-04 21:42:55'),
(12, 30, 'primary', '2026-03-04 21:42:55'),
(12, 31, 'primary', '2026-03-04 21:42:55'),
(12, 32, 'primary', '2026-03-04 21:42:55'),
(12, 33, 'primary', '2026-03-04 21:42:55'),
(12, 34, 'primary', '2026-03-04 21:42:55'),
(12, 35, 'primary', '2026-03-04 21:42:55'),
(12, 36, 'primary', '2026-03-04 21:42:55'),
(12, 37, 'primary', '2026-03-04 21:42:55'),
(12, 38, 'primary', '2026-03-04 21:42:55'),
(14, 39, 'manager', '2026-09-03 16:12:00'),
(15, 39, 'manager', '2026-09-03 16:12:00');

-- --------------------------------------------------------

--
-- Table structure for table `marina_client_profiles`
--

CREATE TABLE `marina_client_profiles` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `created_by_host_id` int(10) UNSIGNED DEFAULT NULL,
  `notes` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Host CRM notes for a guest at a marina (identity lives on users)';

-- --------------------------------------------------------

--
-- Table structure for table `host_client_import_jobs`
--

CREATE TABLE `host_client_import_jobs` (
  `id` int(10) UNSIGNED NOT NULL,
  `host_id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `file_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_sha256` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('validated','processing','committed','expired','failed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'validated',
  `preview_json` json DEFAULT NULL,
  `result_json` json DEFAULT NULL,
  `row_count` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `created_count` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `skipped_count` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `error_count` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `committed_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Staged host CRM client CSV imports (validate then commit)';

-- --------------------------------------------------------

--
-- Table structure for table `marina_pre_checkout_steps`
--

CREATE TABLE `marina_pre_checkout_steps` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `step_order` int(10) UNSIGNED NOT NULL DEFAULT '1',
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `is_required` tinyint(1) DEFAULT '1',
  `allow_later` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Guests may complete this step after payment',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `external_validation` json DEFAULT NULL COMMENT 'External validation configuration (Stripe Identity, Onfido, etc.)'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Configurable pre-checkout steps that guests must complete';

--
-- Dumping data for table `marina_pre_checkout_steps`
--

INSERT INTO `marina_pre_checkout_steps` (`id`, `marina_id`, `step_order`, `title`, `description`, `is_required`, `allow_later`, `is_active`, `created_at`, `updated_at`, `external_validation`) VALUES
(1, 10, 1, 'Insurance input file', 'Upload a valid boat insurance document before arrival.', 1, 0, 1, '2026-06-02 02:11:28', '2026-06-02 02:11:28', NULL),
(2, 10, 2, 'FMM input file', 'Upload the FMM document required for arrival processing.', 1, 0, 1, '2026-06-02 02:11:28', '2026-06-02 02:11:28', NULL),
(3, 29, 1, 'Mexico FMM Concierge', 'Complete after booking and before arrival: fill official Mexican FMM for each crew member, then upload Banjercito / INM documents when available.', 0, 0, 1, '2026-07-07 00:02:22', '2026-07-15 01:01:27', '{\"mode\": \"fmm_concierge\", \"requires_full_crew\": true}'),
(4, 30, 1, 'Mexico FMM Concierge', 'Complete after booking and before arrival: fill official Mexican FMM for each crew member, then upload Banjercito / INM documents when available.', 0, 0, 1, '2026-07-07 00:02:22', '2026-07-15 01:01:27', '{\"mode\": \"fmm_concierge\", \"requires_full_crew\": true}'),
(5, 31, 1, 'Mexico FMM Concierge', 'Complete after booking and before arrival: fill official Mexican FMM for each crew member, then upload Banjercito / INM documents when available.', 0, 0, 1, '2026-07-07 00:02:22', '2026-07-15 01:01:27', '{\"mode\": \"fmm_concierge\", \"requires_full_crew\": true}');

-- --------------------------------------------------------

--
-- Table structure for table `marina_pricing_tiers`
--

CREATE TABLE `marina_pricing_tiers` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `length_min_ft` decimal(8,2) NOT NULL DEFAULT '0.00',
  `length_max_ft` decimal(8,2) DEFAULT NULL COMMENT 'NULL = no upper bound',
  `duration_min_days` int(10) UNSIGNED NOT NULL DEFAULT '1',
  `duration_max_days` int(10) UNSIGNED DEFAULT NULL COMMENT 'NULL = no upper bound',
  `rate_per_foot_usd` decimal(8,4) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `marina_season_rates`
--

CREATE TABLE `marina_season_rates` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `start_month` tinyint(3) UNSIGNED NOT NULL COMMENT '1-12',
  `start_day` tinyint(3) UNSIGNED NOT NULL COMMENT '1-31',
  `end_month` tinyint(3) UNSIGNED NOT NULL COMMENT '1-12',
  `end_day` tinyint(3) UNSIGNED NOT NULL COMMENT '1-31',
  `percent_adjustment` decimal(6,2) NOT NULL COMMENT 'e.g. 25.00 = +25%, -10 = -10%',
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `marina_allowed_boat_types`
--

CREATE TABLE `marina_allowed_boat_types` (
  `marina_id` int(10) UNSIGNED NOT NULL,
  `boat_type_id` int(10) UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `booking_post_stay_charges`
--

CREATE TABLE `booking_post_stay_charges` (
  `id` int(10) UNSIGNED NOT NULL,
  `booking_id` int(10) UNSIGNED NOT NULL,
  `charge_type` enum('electricity','other') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'other',
  `description` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount_usd` decimal(10,2) NOT NULL,
  `created_by_host_id` int(10) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `marina_service_type_pricing`
--

CREATE TABLE `marina_service_type_pricing` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `service_type` enum('slip','dry_stack','shipyard_maintenance') COLLATE utf8mb4_unicode_ci NOT NULL,
  `price_per_day` decimal(10,2) NOT NULL,
  `is_available` tinyint(1) NOT NULL DEFAULT '1',
  `description` text COLLATE utf8mb4_unicode_ci COMMENT 'Optional notes about this service type at this marina',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `marina_service_type_pricing`
--

INSERT INTO `marina_service_type_pricing` (`id`, `marina_id`, `service_type`, `price_per_day`, `is_available`, `description`, `created_at`, `updated_at`) VALUES
(1, 10, 'slip', 165.00, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(2, 11, 'slip', 85.00, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(3, 12, 'slip', 420.00, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(4, 13, 'slip', 110.00, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(5, 14, 'slip', 135.00, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(8, 10, 'dry_stack', 231.25, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(9, 11, 'dry_stack', 118.75, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(10, 12, 'dry_stack', 562.50, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(11, 13, 'dry_stack', 156.25, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(12, 14, 'dry_stack', 181.25, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(15, 10, 'shipyard_maintenance', 323.75, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(16, 11, 'shipyard_maintenance', 166.25, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(17, 12, 'shipyard_maintenance', 787.50, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(18, 13, 'shipyard_maintenance', 218.75, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(19, 14, 'shipyard_maintenance', 253.75, 1, NULL, '2026-03-12 02:41:15', '2026-03-12 02:41:15'),
(20, 29, 'slip', 220.00, 1, 'Transient slip berth', '2026-07-14 22:30:18', '2026-07-14 22:30:18');

-- --------------------------------------------------------

--
-- Table structure for table `marina_slip_layouts`
--

CREATE TABLE `marina_slip_layouts` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `layout_json` json NOT NULL,
  `version` int(10) UNSIGNED NOT NULL DEFAULT '1',
  `updated_by_host_id` int(10) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Canvas layout configuration for marina slip map editor';

--
-- Dumping data for table `marina_slip_layouts`
--

INSERT INTO `marina_slip_layouts` (`id`, `marina_id`, `layout_json`, `version`, `updated_by_host_id`, `created_at`, `updated_at`) VALUES
(1, 10, '{\"lanes\": [], \"nodes\": [{\"x\": 40, \"y\": 40, \"width\": 74, \"height\": 42, \"slipId\": 27, \"rotation\": 0}, {\"x\": 132, \"y\": 40, \"width\": 74, \"height\": 42, \"slipId\": 28, \"rotation\": 0}, {\"x\": 144, \"y\": 192, \"width\": 74, \"height\": 42, \"slipId\": 29, \"rotation\": 0}, {\"x\": 316, \"y\": 40, \"width\": 74, \"height\": 42, \"slipId\": 30, \"rotation\": 0}, {\"x\": 408, \"y\": 40, \"width\": 74, \"height\": 42, \"slipId\": 31, \"rotation\": 0}, {\"x\": 312, \"y\": 240, \"width\": 74, \"height\": 42, \"slipId\": 32, \"rotation\": 0}, {\"x\": 592, \"y\": 40, \"width\": 74, \"height\": 42, \"slipId\": 33, \"rotation\": 0}, {\"x\": 684, \"y\": 40, \"width\": 74, \"height\": 42, \"slipId\": 34, \"rotation\": 0}, {\"x\": 776, \"y\": 40, \"width\": 74, \"height\": 42, \"slipId\": 35, \"rotation\": 0}, {\"x\": 868, \"y\": 40, \"width\": 74, \"height\": 42, \"slipId\": 36, \"rotation\": 0}, {\"x\": 40, \"y\": 112, \"width\": 74, \"height\": 42, \"slipId\": 37, \"rotation\": 0}, {\"x\": 132, \"y\": 112, \"width\": 74, \"height\": 42, \"slipId\": 38, \"rotation\": 0}, {\"x\": 48, \"y\": 192, \"width\": 74, \"height\": 42, \"slipId\": 39, \"rotation\": 0}, {\"x\": 316, \"y\": 112, \"width\": 74, \"height\": 42, \"slipId\": 40, \"rotation\": 0}, {\"x\": 408, \"y\": 120, \"width\": 74, \"height\": 42, \"slipId\": 41, \"rotation\": 0}], \"viewport\": {\"x\": -35.54623332338713, \"y\": 20.022585681583053, \"scale\": 1.243233485874058}, \"schemaVersion\": 3, \"collaborationLock\": null}', 18, 1, '2026-06-01 17:29:11', '2026-06-01 17:33:05');

-- --------------------------------------------------------

--
-- Table structure for table `marina_docks`
--

CREATE TABLE `marina_docks` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Named docks/piers for Slip Studio berth inventory';

-- --------------------------------------------------------

--
-- Table structure for table `marina_slip_addon_catalog`
--

CREATE TABLE `marina_slip_addon_catalog` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `public_id` CHAR(36) NOT NULL,
  `addon_key` VARCHAR(64) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `category` ENUM('energy_meter','hardware','service') NOT NULL DEFAULT 'service',
  `unit_label` VARCHAR(32) DEFAULT NULL COMMENT 'e.g. kWh, each',
  `charge_basis` ENUM('fixed','per_day','per_unit') NOT NULL DEFAULT 'fixed' COMMENT 'fixed = once per stay, per_day = x nights, per_unit = metered (kWh, each)',
  `default_unit_price_usd` DECIMAL(10,4) DEFAULT NULL,
  `is_billable` TINYINT(1) NOT NULL DEFAULT 1,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_msac_public` (`public_id`),
  UNIQUE KEY `uq_msac_marina_key` (`marina_id`, `addon_key`),
  KEY `idx_msac_marina_active` (`marina_id`, `is_active`),
  CONSTRAINT `fk_msac_marina`
    FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_slip_devices` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `slip_id` INT UNSIGNED NOT NULL,
  `catalog_id` INT UNSIGNED DEFAULT NULL,
  `public_id` CHAR(36) NOT NULL,
  `device_type` ENUM('energy_meter','hardware','service') NOT NULL DEFAULT 'energy_meter',
  `label` VARCHAR(200) NOT NULL,
  `external_device_id` VARCHAR(190) DEFAULT NULL COMMENT 'Vendor / IoT device id',
  `adapter_type` ENUM('simulated','manual','webhook','mqtt','modbus','shelly','custom') NOT NULL DEFAULT 'simulated',
  `status` ENUM('online','offline','unknown','error') NOT NULL DEFAULT 'unknown',
  `meta_json` JSON DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_msd_public` (`public_id`),
  KEY `idx_msd_marina_slip` (`marina_id`, `slip_id`),
  KEY `idx_msd_external` (`external_device_id`),
  CONSTRAINT `fk_msd_marina`
    FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_msd_slip`
    FOREIGN KEY (`slip_id`) REFERENCES `slips` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_msd_catalog`
    FOREIGN KEY (`catalog_id`) REFERENCES `marina_slip_addon_catalog` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_slip_meter_readings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `device_id` INT UNSIGNED NOT NULL,
  `booking_id` INT UNSIGNED DEFAULT NULL,
  `reading_kwh` DECIMAL(12,4) NOT NULL,
  `delta_kwh` DECIMAL(12,4) DEFAULT NULL,
  `source` ENUM('simulated','manual','webhook','iot') NOT NULL DEFAULT 'manual',
  `recorded_at` DATETIME NOT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `notes` VARCHAR(500) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_msmr_device_time` (`device_id`, `recorded_at`),
  KEY `idx_msmr_booking` (`booking_id`),
  CONSTRAINT `fk_msmr_device`
    FOREIGN KEY (`device_id`) REFERENCES `marina_slip_devices` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_msmr_booking`
    FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_msmr_host`
    FOREIGN KEY (`created_by_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `moorings`
--

CREATE TABLE `moorings` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `mooring_type_id` int(10) UNSIGNED NOT NULL,
  `mooring_number` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `max_boat_length_meters` decimal(8,2) NOT NULL,
  `max_boat_weight_tons` decimal(10,2) DEFAULT NULL,
  `depth_meters` decimal(8,2) DEFAULT NULL,
  `price_per_day` decimal(10,2) NOT NULL,
  `is_available` tinyint(1) DEFAULT '1',
  `latitude` decimal(10,8) DEFAULT NULL,
  `longitude` decimal(11,8) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `moorings`
--

INSERT INTO `moorings` (`id`, `marina_id`, `mooring_type_id`, `mooring_number`, `description`, `max_boat_length_meters`, `max_boat_weight_tons`, `depth_meters`, `price_per_day`, `is_available`, `latitude`, `longitude`, `created_at`, `updated_at`) VALUES
(9, 10, 1, 'MB-01', 'Fixed mooring ball in protected waters with Golden Gate views', 15.24, 20.00, 15.00, 75.00, 1, 37.80393000, -122.44277000, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(10, 10, 1, 'MB-02', 'Premium mooring ball suitable for larger sailboats', 18.29, 30.00, 18.00, 85.00, 1, 37.80493000, -122.44177000, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(11, 10, 2, 'SM-01', 'Traditional swing mooring in Sausalito area', 12.19, 15.00, 12.00, 65.00, 1, 37.85900000, -122.48200000, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(12, 11, 1, 'TB-01', 'Fixed mooring ball in Tampa Bay with easy Gulf access', 12.19, 12.00, 8.00, 45.00, 1, 27.94652000, -82.51753000, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(13, 11, 1, 'TB-02', 'Family-friendly mooring ball perfect for weekend trips', 10.67, 8.00, 6.00, 40.00, 1, 27.94852000, -82.51953000, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(14, 11, 2, 'TS-01', 'Swing mooring near fishing grounds', 9.14, 6.00, 5.00, 35.00, 1, 27.95000000, -82.52000000, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(15, 12, 4, 'MM-01', 'Mediterranean-style mooring for luxury yachts', 30.48, 100.00, 25.00, 180.00, 1, 25.78035000, -80.13105000, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(16, 12, 1, 'MB-VIP', 'VIP mooring ball with concierge services', 24.38, 60.00, 20.00, 150.00, 1, 25.78235000, -80.12905000, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(17, 12, 5, 'AS-01', 'Alongside mooring for mega yachts', 45.72, 200.00, 30.00, 250.00, 1, 25.78135000, -80.13205000, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(18, 13, 1, 'GB-01', 'Fixed mooring ball near fishing channels', 10.67, 10.00, 4.00, 30.00, 1, 29.31165000, -94.79188000, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(19, 13, 2, 'GS-01', 'Swing mooring for sport fishing boats', 12.19, 12.00, 5.00, 35.00, 1, 29.31265000, -94.79088000, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(20, 13, 1, 'GB-02', 'Mooring ball with easy Gulf access', 9.14, 8.00, 3.00, 28.00, 1, 29.31365000, -94.78988000, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(21, 14, 1, 'PS-01', 'Fixed mooring in protected waters with mountain views', 15.24, 25.00, 25.00, 60.00, 1, 47.64154000, -122.38846000, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(22, 14, 2, 'PS-02', 'Swing mooring popular with sailing enthusiasts', 18.29, 35.00, 30.00, 70.00, 1, 47.64254000, -122.38746000, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(23, 14, 1, 'EB-01', 'Elliott Bay mooring ball with city views', 12.19, 18.00, 20.00, 55.00, 1, 47.63954000, -122.39046000, '2026-02-14 05:07:02', '2026-02-14 05:07:02');

-- --------------------------------------------------------

--
-- Table structure for table `mooring_types`
--

CREATE TABLE `mooring_types` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `icon` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `mooring_types`
--

INSERT INTO `mooring_types` (`id`, `name`, `slug`, `description`, `icon`, `is_active`) VALUES
(1, 'Fixed Mooring Ball', 'fixed-ball', 'Permanent mooring ball anchored to seabed', '⚫', 1),
(2, 'Swing Mooring', 'swing', 'Traditional swing mooring system', '🔄', 1),
(3, 'Pile Mooring', 'pile', 'Mooring to fixed piles', '📍', 1),
(4, 'Med Mooring', 'med', 'Mediterranean style stern-to mooring', '🎯', 1),
(5, 'Alongside Mooring', 'alongside', 'Mooring alongside another vessel or pontoon', '🚢', 1);

-- --------------------------------------------------------

--
-- Table structure for table `points`
--

CREATE TABLE `points` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED DEFAULT NULL,
  `point_type_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `latitude` decimal(10,8) NOT NULL,
  `longitude` decimal(11,8) NOT NULL,
  `is_public` tinyint(1) DEFAULT '1',
  `is_active` tinyint(1) DEFAULT '1',
  `contact_info` text COLLATE utf8mb4_unicode_ci,
  `operating_hours` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `points`
--

INSERT INTO `points` (`id`, `marina_id`, `point_type_id`, `name`, `description`, `latitude`, `longitude`, `is_public`, `is_active`, `contact_info`, `operating_hours`, `created_at`, `updated_at`) VALUES
(21, 10, 1, 'Bay Area Fuel Dock', 'Full-service fuel dock with diesel and gasoline', 37.80593000, -122.44077000, 1, 1, 'VHF Channel 16', '06:00-20:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(22, 10, 2, 'Marina Pump-Out Station', 'Self-service pump-out facility', 37.80393000, -122.44377000, 1, 1, NULL, '24 hours', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(23, 10, 3, 'Waterfront Grill', 'Upscale marina restaurant with Golden Gate views', 37.80693000, -122.43977000, 1, 1, '(415) 555-0199', '11:00-22:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(24, 10, 5, 'Pacific Marine Supply', 'Complete marine chandlery and parts store', 37.80793000, -122.43877000, 1, 1, '(415) 555-0188', '08:00-18:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(25, 11, 1, 'Gulf Coast Fuel', 'Budget-friendly fuel dock', 27.94852000, -82.51653000, 1, 1, 'VHF Channel 9', '06:00-19:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(26, 11, 3, 'Sunset Café', 'Family restaurant with sunset views', 27.94652000, -82.51853000, 1, 1, '(813) 555-0299', '07:00-21:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(27, 11, 4, 'Marina Market', 'Convenience store and basic provisions', 27.94552000, -82.51953000, 1, 1, '(813) 555-0288', '06:00-22:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(28, 11, 7, 'Coin Laundry', 'Self-service laundry facilities', 27.94752000, -82.51753000, 1, 1, NULL, '24 hours', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(29, 12, 1, 'Luxury Marine Fuel', 'Premium fuel services for mega yachts', 25.78235000, -80.12805000, 0, 1, 'Concierge: (305) 555-0388', '24 hours', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(30, 12, 3, 'Ocean View Restaurant', 'Fine dining with ocean views', 25.78035000, -80.13205000, 0, 1, 'Reservations: (305) 555-0377', '18:00-23:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(31, 12, 6, 'Elite Marine Services', 'High-end yacht maintenance and repair', 25.78335000, -80.12905000, 0, 1, '(305) 555-0366', '07:00-17:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(32, 12, 8, 'Spa & Wellness Center', 'Full-service spa facilities for yacht guests', 25.78135000, -80.13105000, 0, 1, '(305) 555-0355', '09:00-19:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(33, 13, 1, 'Island Fuel Dock', 'Fuel dock specializing in fishing boats', 29.31365000, -94.78888000, 1, 1, 'VHF Channel 12', '05:00-19:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(34, 13, 4, 'Bait & Tackle Shop', 'Full-service bait shop and fishing supplies', 29.31165000, -94.79288000, 1, 1, '(409) 555-0488', '05:00-20:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(35, 13, 6, 'Gulf Coast Marine Repair', 'Engine repair and boat maintenance', 29.31265000, -94.79188000, 1, 1, '(409) 555-0477', '07:00-17:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(36, 13, 3, 'Fisherman\'s Wharf Restaurant', 'Casual dining with fresh seafood', 29.30965000, -94.79388000, 1, 1, '(409) 555-0466', '11:00-21:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(37, 14, 1, 'Northwest Marine Fuel', 'Full-service fuel dock with marine supplies', 47.64254000, -122.38646000, 1, 1, 'VHF Channel 78A', '07:00-19:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(38, 14, 3, 'Puget Sound Brewery', 'Waterfront brewery and restaurant', 47.64154000, -122.38946000, 1, 1, '(206) 555-0588', '11:00-23:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(39, 14, 5, 'Seattle Marine Center', 'Comprehensive marine supply store', 47.63954000, -122.39146000, 1, 1, '(206) 555-0577', '08:00-18:00', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(40, 14, 9, 'Harbor WiFi Zone', 'High-speed internet access point', 47.64054000, -122.38846000, 1, 1, 'Free WiFi: HarborNet', '24 hours', '2026-02-14 05:07:02', '2026-02-14 05:07:02');

-- --------------------------------------------------------

--
-- Table structure for table `point_types`
--

CREATE TABLE `point_types` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `icon` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `color` varchar(7) COLLATE utf8mb4_unicode_ci DEFAULT '#0066CC',
  `is_active` tinyint(1) DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `point_types`
--

INSERT INTO `point_types` (`id`, `name`, `slug`, `description`, `icon`, `color`, `is_active`) VALUES
(1, 'Fuel Station', 'fuel', 'Fuel dock or station', '⛽', '#FF6B6B', 1),
(2, 'Pump-Out', 'pumpout', 'Waste pump-out facility', '🚽', '#4ECDC4', 1),
(3, 'Restaurant', 'restaurant', 'Restaurant or dining facility', '🍽️', '#FFE66D', 1),
(4, 'Grocery', 'grocery', 'Grocery store or provisioning', '🛒', '#95E1D3', 1),
(5, 'Marine Store', 'marine-store', 'Chandlery or marine supplies', '⚙️', '#FF9A8B', 1),
(6, 'Repair Shop', 'repair', 'Boat repair or maintenance', '🔧', '#6C5CE7', 1),
(7, 'Laundry', 'laundry', 'Laundry facility', '🧺', '#A8E6CF', 1),
(8, 'Shower', 'shower', 'Shower facilities', '🚿', '#74B9FF', 1),
(9, 'WiFi Zone', 'wifi', 'WiFi hotspot', '📶', '#FD79A8', 1),
(10, 'Hazard', 'hazard', 'Navigation hazard or danger', '⚠️', '#FF0000', 1);

-- --------------------------------------------------------

--
-- Table structure for table `pre_checkout_step_fields`
--

CREATE TABLE `pre_checkout_step_fields` (
  `id` int(10) UNSIGNED NOT NULL,
  `step_id` int(10) UNSIGNED NOT NULL,
  `field_order` int(10) UNSIGNED NOT NULL DEFAULT '1',
  `field_type` enum('text','textarea','email','phone','number','date','select','checkbox','radio','file','multiple_files') COLLATE utf8mb4_unicode_ci NOT NULL,
  `field_label` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `field_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `placeholder` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `help_text` text COLLATE utf8mb4_unicode_ci,
  `is_required` tinyint(1) DEFAULT '1',
  `validation_rules` json DEFAULT NULL COMMENT 'JSON object with validation rules (min, max, pattern, etc.)',
  `options` json DEFAULT NULL COMMENT 'For select, radio, checkbox - array of options',
  `file_types_allowed` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Comma-separated file extensions for file uploads (e.g., pdf,jpg,png)',
  `max_file_size_mb` int(10) UNSIGNED DEFAULT '10',
  `max_files` int(10) UNSIGNED DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Dynamic form fields for each pre-checkout step';

--
-- Dumping data for table `pre_checkout_step_fields`
--

INSERT INTO `pre_checkout_step_fields` (`id`, `step_id`, `field_order`, `field_type`, `field_label`, `field_name`, `placeholder`, `help_text`, `is_required`, `validation_rules`, `options`, `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 'file', 'Insurance input file', 'insurance_input_file', NULL, 'Accepted formats: PDF, JPG, JPEG, PNG (max 12MB).', 1, NULL, NULL, 'pdf,jpg,jpeg,png', 12, 1, '2026-06-02 02:11:28', '2026-06-02 02:11:28'),
(2, 2, 1, 'file', 'FMM input file', 'fmm_input_file', NULL, 'Accepted formats: PDF, JPG, JPEG, PNG (max 12MB).', 1, NULL, NULL, 'pdf,jpg,jpeg,png', 12, 1, '2026-06-02 02:11:28', '2026-06-02 02:11:28'),
(3, 3, 1, 'file', 'Banjercito payment receipt', 'banjercito_receipt', NULL, 'Upload your Banjercito payment receipt (PDF or image, max 12MB).', 0, NULL, NULL, 'pdf,jpg,jpeg,png', 12, 1, '2026-07-07 00:02:22', '2026-07-07 00:02:22'),
(4, 3, 2, 'file', 'INM authorization email', 'inm_authorization', NULL, 'Upload the authorization email from INM (PDF or image, max 12MB).', 0, NULL, NULL, 'pdf,jpg,jpeg,png', 12, 1, '2026-07-07 00:02:22', '2026-07-07 00:02:22'),
(5, 3, 3, 'file', 'FMM document (optional)', 'fmm_input_file', NULL, 'Upload stamped FMM after port of entry if available.', 0, NULL, NULL, 'pdf,jpg,jpeg,png', 12, 1, '2026-07-07 00:02:22', '2026-07-07 00:02:22'),
(6, 4, 1, 'file', 'Banjercito payment receipt', 'banjercito_receipt', NULL, 'Upload your Banjercito payment receipt (PDF or image, max 12MB).', 0, NULL, NULL, 'pdf,jpg,jpeg,png', 12, 1, '2026-07-07 00:02:22', '2026-07-07 00:02:22'),
(7, 4, 2, 'file', 'INM authorization email', 'inm_authorization', NULL, 'Upload the authorization email from INM (PDF or image, max 12MB).', 0, NULL, NULL, 'pdf,jpg,jpeg,png', 12, 1, '2026-07-07 00:02:22', '2026-07-07 00:02:22'),
(8, 4, 3, 'file', 'FMM document (optional)', 'fmm_input_file', NULL, 'Upload stamped FMM after port of entry if available.', 0, NULL, NULL, 'pdf,jpg,jpeg,png', 12, 1, '2026-07-07 00:02:22', '2026-07-07 00:02:22'),
(9, 5, 1, 'file', 'Banjercito payment receipt', 'banjercito_receipt', NULL, 'Upload your Banjercito payment receipt (PDF or image, max 12MB).', 0, NULL, NULL, 'pdf,jpg,jpeg,png', 12, 1, '2026-07-07 00:02:22', '2026-07-07 00:02:22'),
(10, 5, 2, 'file', 'INM authorization email', 'inm_authorization', NULL, 'Upload the authorization email from INM (PDF or image, max 12MB).', 0, NULL, NULL, 'pdf,jpg,jpeg,png', 12, 1, '2026-07-07 00:02:22', '2026-07-07 00:02:22'),
(11, 5, 3, 'file', 'FMM document (optional)', 'fmm_input_file', NULL, 'Upload stamped FMM after port of entry if available.', 0, NULL, NULL, 'pdf,jpg,jpeg,png', 12, 1, '2026-07-07 00:02:22', '2026-07-07 00:02:22');

-- --------------------------------------------------------

--
-- Table structure for table `pre_checkout_temp_uploads`
--

CREATE TABLE `pre_checkout_temp_uploads` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `step_id` int(10) UNSIGNED NOT NULL,
  `field_id` int(10) UNSIGNED NOT NULL,
  `file_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_path` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Full path from uploadPDFs API',
  `file_size` int(10) UNSIGNED NOT NULL COMMENT 'Size in bytes',
  `file_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `session_token` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Optional session identifier',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Temporary storage for pre-checkout file uploads before booking creation';

-- --------------------------------------------------------

--
-- Table structure for table `ratings`
--

CREATE TABLE `ratings` (
  `id` int(10) UNSIGNED NOT NULL,
  `review_id` int(10) UNSIGNED NOT NULL,
  `rating_category_id` int(10) UNSIGNED NOT NULL,
  `score` tinyint(3) UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `rating_categories`
--

CREATE TABLE `rating_categories` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `icon` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `weight` decimal(3,2) DEFAULT '1.00',
  `is_active` tinyint(1) DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `rating_categories`
--

INSERT INTO `rating_categories` (`id`, `name`, `slug`, `description`, `icon`, `weight`, `is_active`) VALUES
(1, 'Facilities', 'facilities', 'Quality of marina facilities', '🏢', 1.20, 1),
(2, 'Location', 'location', 'Convenience and accessibility', '📍', 1.00, 1),
(3, 'Value', 'value', 'Value for money', '💰', 1.10, 1),
(4, 'Cleanliness', 'cleanliness', 'Cleanliness and maintenance', '✨', 1.15, 1),
(5, 'Staff', 'staff', 'Staff helpfulness and service', '👥', 1.10, 1),
(6, 'Security', 'security', 'Safety and security measures', '🔒', 1.05, 1);

-- --------------------------------------------------------

--
-- Table structure for table `reviews`
--

CREATE TABLE `reviews` (
  `id` int(10) UNSIGNED NOT NULL,
  `booking_id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `rating` tinyint(3) UNSIGNED NOT NULL,
  `comment` text COLLATE utf8mb4_unicode_ci,
  `is_approved` tinyint(1) DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `seabeds`
--

CREATE TABLE `seabeds` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED DEFAULT NULL,
  `anchorage_id` int(10) UNSIGNED DEFAULT NULL,
  `seabed_type_id` int(10) UNSIGNED NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `depth_meters` decimal(8,2) DEFAULT NULL,
  `notes` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `seabeds`
--

INSERT INTO `seabeds` (`id`, `marina_id`, `anchorage_id`, `seabed_type_id`, `description`, `depth_meters`, `notes`, `created_at`) VALUES
(23, 10, 9, 2, 'Muddy bottom in protected anchorage provides excellent holding', 15.00, 'Excellent anchor holding, recommended for overnight stays', '2026-02-14 05:17:07'),
(24, 10, 10, 1, 'Sandy bottom with patches of mud, good holding quality', 12.00, 'Good holding in most weather conditions', '2026-02-14 05:17:07'),
(25, 11, 11, 1, 'Sandy bottom typical of Gulf Coast waters', 9.00, 'Good holding for most anchor types', '2026-02-14 05:17:07'),
(26, 11, 12, 8, 'Mixed sand and shell bottom composition', 7.00, 'Moderate holding, check anchor frequently', '2026-02-14 05:17:07'),
(27, 12, 13, 1, 'Clean sandy bottom in harbor waters', 18.00, 'Good holding, easy anchor retrieval', '2026-02-14 05:17:07'),
(28, 12, 14, 3, 'Clay bottom provides excellent anchor holding', 22.00, 'Excellent holding but may require windlass for retrieval', '2026-02-14 05:17:07'),
(29, 13, 15, 2, 'Muddy bottom with excellent holding characteristics', 6.00, 'Excellent holding, popular with fishing boats', '2026-02-14 05:17:07'),
(30, 13, 16, 8, 'Mixed mud and sand bottom in protected bayou', 4.00, 'Good holding in calm conditions', '2026-02-14 05:17:07'),
(31, 14, 17, 2, 'Deep mud bottom with excellent holding quality', 25.00, 'Excellent holding even in strong tidal currents', '2026-02-14 05:17:07'),
(32, 14, 18, 6, 'Gravel and sand mix typical of Pacific Northwest', 35.00, 'Moderate holding, suitable for short stays', '2026-02-14 05:17:07'),
(36, 19, NULL, 1, 'Sandy seabed with strong holding.', 9.00, 'Deep-water access suitable for large yachts.', '2026-03-02 01:43:07'),
(37, 20, NULL, 1, 'Sandy bottom near inlet.', 10.00, 'Good holding; exposed to ocean swells.', '2026-03-02 01:43:07'),
(38, 21, NULL, 8, 'Mixed sand and mud, sheltered basin.', 6.50, 'Well-protected basin.', '2026-03-02 01:43:07'),
(39, 22, NULL, 1, 'Mixed sand and mud bottom.', 8.50, 'Protected harbor basin.', '2026-03-02 01:43:07'),
(40, 23, NULL, 1, 'Sandy shoal areas; protected inner harbor.', 7.00, 'Good holding inside harbor.', '2026-03-02 01:43:07'),
(41, 24, NULL, 6, 'River mud/gravels typical of Hudson estuary.', 5.00, 'Tidal currents can be strong.', '2026-03-02 01:43:07'),
(42, 25, NULL, 1, 'Sandy bottom, calm waters.', 5.00, 'Good protection from northerly winds.', '2026-03-02 01:43:07'),
(43, 26, NULL, 1, 'Sandy channels with marked approach.', 6.00, 'Tidal range moderate.', '2026-03-02 01:43:07'),
(44, 27, NULL, 1, 'Sheltered sandy bottom.', 6.00, 'Classic tidal harbor.', '2026-03-02 01:43:07'),
(45, 28, NULL, 6, 'Rocky/sandy mix common to Maine coast.', 8.00, 'Seasonal winter closures possible.', '2026-03-02 01:43:07'),
(46, 29, NULL, 1, 'Sandy seabed typical of Baja coast.', 10.00, 'Deep-water marina basin.', '2026-03-02 01:43:07'),
(47, 30, NULL, 1, 'Sandy and mixed seabed.', 7.50, 'Protected marina channel.', '2026-03-02 01:43:07'),
(48, 31, NULL, 1, 'Sandy bottom; good holding near channel.', 8.00, 'Close to tourist district.', '2026-03-02 01:43:07'),
(49, 32, NULL, 8, 'Mixed sand and rock near bay entrance.', 7.00, 'Busy commercial approaches.', '2026-03-02 01:43:07'),
(50, 33, NULL, 1, 'Sandy bottom; channel marked.', 6.00, 'Tropical conditions.', '2026-03-02 01:43:07'),
(51, 34, NULL, 8, 'Mixed sand and silt in bay.', 9.00, 'Tidal currents moderate.', '2026-03-02 01:43:07'),
(52, 35, NULL, 1, 'Sandy gulf approaches; dredged channel.', 4.00, 'Watch for weather.', '2026-03-02 01:43:07'),
(53, 36, NULL, 6, 'Freshwater lake bottom, mixed gravels.', 6.00, 'Seasonal ice closure in winter.', '2026-03-02 01:43:07'),
(54, 37, NULL, 1, 'Sandy basin with protected slips.', 9.00, 'Popular transient stop.', '2026-03-02 01:43:07'),
(55, 38, NULL, 1, 'Sandy mud in upper bay approach.', 6.50, 'Shallow berths in some slips.', '2026-03-02 01:43:07'),
(56, 39, NULL, 1, 'Breakwater-protected marina basin on Todos Santos Bay. Reinforced concrete slips; fuel dock with filtered diesel and gasoline.', 3.00, 'Official listing: max draught about 3 m (10 ft). Entrance 31°51.643′N 116°40.606′W. Dockmaster VHF 71.', '2026-09-03 16:12:00');

-- --------------------------------------------------------

--
-- Table structure for table `seabed_types`
--

CREATE TABLE `seabed_types` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `holding_quality` enum('excellent','good','moderate','poor') COLLATE utf8mb4_unicode_ci DEFAULT 'good',
  `icon` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `name_es` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description_es` text COLLATE utf8mb4_unicode_ci
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `seabed_types`
--

INSERT INTO `seabed_types` (`id`, `name`, `slug`, `description`, `holding_quality`, `icon`, `is_active`) VALUES
(1, 'Sand', 'sand', 'Sandy bottom - good holding', 'good', '🏖️', 1),
(2, 'Mud', 'mud', 'Muddy bottom - excellent holding', 'excellent', '🟤', 1),
(3, 'Clay', 'clay', 'Clay bottom - excellent holding', 'excellent', '🧱', 1),
(4, 'Rock', 'rock', 'Rocky bottom - poor holding', 'poor', '🪨', 1),
(5, 'Coral', 'coral', 'Coral bottom - poor holding, avoid anchoring', 'poor', '🪸', 1),
(6, 'Gravel', 'gravel', 'Gravel bottom - moderate holding', 'moderate', '⚪', 1),
(7, 'Weed', 'weed', 'Weedy bottom - poor holding', 'poor', '🌿', 1),
(8, 'Mixed', 'mixed', 'Mixed bottom composition', 'moderate', '🔀', 1);

-- --------------------------------------------------------

--
-- Table structure for table `settings`
--

CREATE TABLE `settings` (
  `id` int(10) UNSIGNED NOT NULL,
  `key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `value` text COLLATE utf8mb4_unicode_ci,
  `type` enum('string','number','boolean','json') COLLATE utf8mb4_unicode_ci DEFAULT 'string',
  `description` text COLLATE utf8mb4_unicode_ci,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `settings`
--

INSERT INTO `settings` (`id`, `key`, `value`, `type`, `description`, `updated_at`) VALUES
(1, 'site_name', 'DockNow', 'string', 'Application name', '2025-11-29 23:06:28'),
(2, 'service_fee_percentage', '10', 'number', 'Service fee percentage', '2025-11-29 23:06:28'),
(3, 'stripe_mode', 'test', 'string', 'Stripe mode: test or live', '2025-11-29 23:06:28'),
(4, 'maintenance_mode', 'false', 'boolean', 'Site maintenance mode', '2025-11-29 23:06:28');

-- --------------------------------------------------------

--
-- Table structure for table `slips`
--

CREATE TABLE `slips` (
  `id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `slip_number` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `length_meters` decimal(8,2) NOT NULL,
  `width_meters` decimal(8,2) NOT NULL,
  `depth_meters` decimal(8,2) DEFAULT NULL,
  `price_per_day` decimal(10,2) NOT NULL,
  `is_available` tinyint(1) DEFAULT '1',
  `is_reserved` tinyint(1) DEFAULT '0',
  `has_power` tinyint(1) DEFAULT '1',
  `has_water` tinyint(1) DEFAULT '1',
  `power_capacity_amps` int(11) DEFAULT NULL,
  `notes` text COLLATE utf8mb4_unicode_ci,
  `dock_id` int(10) UNSIGNED DEFAULT NULL,
  `berth_type` enum('fixed','floating','mooring') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'fixed',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `slips`
--

INSERT INTO `slips` (`id`, `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`, `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`, `power_capacity_amps`, `notes`, `created_at`, `updated_at`) VALUES
(27, 10, 'A1', 7.62, 3.05, 3.00, 165.00, 1, 0, 1, 1, 30, 'Prime location with Golden Gate view', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(28, 10, 'A2', 7.62, 3.05, 3.00, 165.00, 1, 0, 1, 1, 30, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(29, 10, 'A3', 9.14, 3.35, 3.20, 175.00, 1, 0, 1, 1, 50, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(30, 10, 'A4', 9.14, 3.35, 3.20, 175.00, 1, 0, 1, 1, 50, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(31, 10, 'A5', 9.14, 3.35, 3.20, 175.00, 0, 1, 1, 1, 50, 'Reserved for monthly tenant', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(32, 10, 'B1', 10.67, 3.66, 3.50, 185.00, 1, 0, 1, 1, 50, 'Protected slip', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(33, 10, 'B2', 10.67, 3.66, 3.50, 185.00, 1, 0, 1, 1, 50, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(34, 10, 'B3', 12.19, 4.27, 4.00, 195.00, 1, 0, 1, 1, 100, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(35, 10, 'B4', 12.19, 4.27, 4.00, 195.00, 1, 0, 1, 1, 100, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(36, 10, 'B5', 12.19, 4.27, 4.00, 195.00, 1, 0, 1, 1, 100, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(37, 10, 'C1', 15.24, 4.57, 4.50, 225.00, 1, 0, 1, 1, 100, 'Suitable for large yachts', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(38, 10, 'C2', 15.24, 4.57, 4.50, 225.00, 1, 0, 1, 1, 100, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(39, 10, 'C3', 18.29, 5.49, 5.00, 275.00, 1, 0, 1, 1, 200, 'Premium large slip', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(40, 10, 'C4', 18.29, 5.49, 5.00, 275.00, 1, 0, 1, 1, 200, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(41, 10, 'D1', 21.34, 6.10, 5.50, 325.00, 1, 0, 1, 1, 200, 'Mega yacht slip', '2026-02-14 05:07:02', '2026-06-01 17:21:38'),
(42, 11, '1', 6.71, 2.74, 2.50, 85.00, 1, 0, 1, 1, 30, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(43, 11, '2', 6.71, 2.74, 2.50, 85.00, 1, 0, 1, 1, 30, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(44, 11, '3', 7.62, 3.05, 2.80, 90.00, 1, 0, 1, 1, 30, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(45, 11, '4', 7.62, 3.05, 2.80, 90.00, 1, 0, 1, 1, 30, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(46, 11, '5', 9.14, 3.35, 3.00, 95.00, 1, 0, 1, 1, 50, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(47, 11, '6', 9.14, 3.35, 3.00, 95.00, 1, 0, 1, 1, 50, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(48, 11, '7', 10.67, 3.66, 3.20, 105.00, 1, 0, 1, 1, 50, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(49, 11, '8', 10.67, 3.66, 3.20, 105.00, 1, 0, 1, 1, 50, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(50, 11, '9', 12.19, 4.27, 3.50, 115.00, 1, 0, 1, 1, 100, 'Near boat ramp', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(51, 11, '10', 12.19, 4.27, 3.50, 115.00, 1, 0, 1, 1, 100, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(52, 12, 'VIP-1', 18.29, 5.49, 6.00, 420.00, 1, 0, 1, 1, 200, 'VIP slip with concierge service', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(53, 12, 'VIP-2', 21.34, 6.10, 7.00, 480.00, 1, 0, 1, 1, 200, 'Premium VIP slip', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(54, 12, 'VIP-3', 24.38, 7.32, 8.00, 550.00, 1, 0, 1, 1, 400, 'Super yacht slip', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(55, 12, 'MEGA-1', 30.48, 9.14, 8.00, 750.00, 1, 0, 1, 1, 400, 'Mega yacht berth with full services', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(56, 12, 'MEGA-2', 36.58, 10.67, 8.00, 950.00, 1, 0, 1, 1, 400, 'Large mega yacht berth', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(57, 12, 'MEGA-3', 45.72, 12.19, 8.00, 1250.00, 1, 0, 1, 1, 800, 'Ultra-luxury mega yacht berth', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(58, 13, 'F1', 7.62, 3.05, 2.80, 110.00, 1, 0, 1, 1, 30, 'Perfect for fishing boats', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(59, 13, 'F2', 7.62, 3.05, 2.80, 110.00, 1, 0, 1, 1, 30, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(60, 13, 'F3', 9.14, 3.35, 3.00, 120.00, 1, 0, 1, 1, 50, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(61, 13, 'F4', 9.14, 3.35, 3.00, 120.00, 1, 0, 1, 1, 50, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(62, 13, 'F5', 10.67, 3.66, 3.20, 130.00, 1, 0, 1, 1, 50, 'Near ice house', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(63, 13, 'F6', 10.67, 3.66, 3.20, 130.00, 1, 0, 1, 1, 50, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(64, 13, 'S1', 12.19, 4.27, 3.50, 140.00, 1, 0, 1, 1, 100, 'Sport fishing slip', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(65, 13, 'S2', 12.19, 4.27, 3.50, 140.00, 1, 0, 1, 1, 100, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(66, 13, 'S3', 15.24, 4.57, 4.00, 165.00, 1, 0, 1, 1, 100, 'Large sport fishing slip', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(67, 14, 'S-1', 9.14, 3.35, 3.50, 135.00, 1, 0, 1, 1, 50, 'Perfect for sailboats', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(68, 14, 'S-2', 9.14, 3.35, 3.50, 135.00, 1, 0, 1, 1, 50, NULL, '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(69, 14, 'S-3', 10.67, 3.66, 4.00, 145.00, 1, 0, 1, 1, 50, 'Covered slip', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(70, 14, 'S-4', 10.67, 3.66, 4.00, 145.00, 1, 0, 1, 1, 50, 'Covered slip', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(71, 14, 'S-5', 12.19, 4.27, 4.50, 155.00, 1, 0, 1, 1, 100, 'Large sailboat slip', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(72, 14, 'S-6', 12.19, 4.27, 4.50, 155.00, 1, 0, 1, 1, 100, 'Covered large slip', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(73, 14, 'Y-1', 15.24, 4.57, 5.00, 175.00, 1, 0, 1, 1, 100, 'Cruising yacht slip', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(74, 14, 'Y-2', 15.24, 4.57, 5.00, 175.00, 1, 0, 1, 1, 100, 'Protected yacht slip', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(75, 14, 'Y-3', 18.29, 5.49, 5.50, 205.00, 1, 0, 1, 1, 200, 'Large yacht slip with mountain view', '2026-02-14 05:07:02', '2026-02-14 05:07:02'),
(76, 29, 'A1', 12.00, 4.00, 4.00, 220.00, 1, 0, 1, 1, 50, 'FMM test slip', '2026-07-14 22:30:18', '2026-07-14 22:30:18'),
(77, 29, 'A2', 15.00, 5.00, 5.00, 280.00, 1, 0, 1, 1, 100, 'FMM test slip', '2026-07-14 22:30:18', '2026-07-14 22:30:18'),
(78, 29, 'B1', 18.00, 6.00, 5.50, 350.00, 1, 0, 1, 1, 200, 'FMM test slip (larger)', '2026-07-14 22:30:18', '2026-07-14 22:30:18');

--
-- Triggers `slips`
--
DELIMITER $$
CREATE TRIGGER `tr_slips_after_delete` AFTER DELETE ON `slips` FOR EACH ROW BEGIN
    UPDATE marinas 
    SET 
        total_slips = (SELECT COUNT(*) FROM slips WHERE marina_id = OLD.marina_id),
        available_slips = (SELECT COUNT(*) FROM slips WHERE marina_id = OLD.marina_id AND is_available = 1)
    WHERE id = OLD.marina_id;
END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `tr_slips_after_insert` AFTER INSERT ON `slips` FOR EACH ROW BEGIN
    UPDATE marinas 
    SET 
        total_slips = (SELECT COUNT(*) FROM slips WHERE marina_id = NEW.marina_id),
        available_slips = (SELECT COUNT(*) FROM slips WHERE marina_id = NEW.marina_id AND is_available = 1)
    WHERE id = NEW.marina_id;
END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `tr_slips_after_update` AFTER UPDATE ON `slips` FOR EACH ROW BEGIN
    UPDATE marinas 
    SET 
        total_slips = (SELECT COUNT(*) FROM slips WHERE marina_id = NEW.marina_id),
        available_slips = (SELECT COUNT(*) FROM slips WHERE marina_id = NEW.marina_id AND is_available = 1)
    WHERE id = NEW.marina_id;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `stripe_identity_verifications`
--

CREATE TABLE `stripe_identity_verifications` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `step_id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `session_id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('pending','verified','requires_input','canceled','processing') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `verified_data` json DEFAULT NULL COMMENT 'Verified identity data from Stripe',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Stores Stripe Identity verification sessions';

-- --------------------------------------------------------

--
-- Table structure for table `support_tickets`
--

CREATE TABLE `support_tickets` (
  `id` int(10) UNSIGNED NOT NULL,
  `ticket_number` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` int(10) UNSIGNED DEFAULT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `subject` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` enum('booking','payment','technical','account','marina','other') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'other',
  `priority` enum('low','medium','high','urgent') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'medium',
  `status` enum('open','in_progress','waiting_response','resolved','closed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'open',
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `booking_id` int(10) UNSIGNED DEFAULT NULL,
  `assigned_to` int(10) UNSIGNED DEFAULT NULL,
  `resolved_at` timestamp NULL DEFAULT NULL,
  `closed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `source` enum('form','assistant') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'form',
  `support_chat_id` bigint UNSIGNED DEFAULT NULL,
  `host_id` int(10) UNSIGNED DEFAULT NULL COMMENT 'Set when a marina host opened the ticket'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `support_ticket_attachments`
--

CREATE TABLE `support_ticket_attachments` (
  `id` int(10) UNSIGNED NOT NULL,
  `ticket_id` int(10) UNSIGNED NOT NULL,
  `message_id` int(10) UNSIGNED DEFAULT NULL,
  `filename` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `original_filename` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_path` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_type` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `file_size` int(10) UNSIGNED DEFAULT NULL,
  `uploaded_by` int(10) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `support_ticket_messages`
--

CREATE TABLE `support_ticket_messages` (
  `id` int(10) UNSIGNED NOT NULL,
  `ticket_id` int(10) UNSIGNED NOT NULL,
  `sender_type` enum('user','admin','host','assistant') COLLATE utf8mb4_unicode_ci NOT NULL,
  `sender_id` int(10) UNSIGNED DEFAULT NULL,
  `sender_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_internal_note` tinyint(1) DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(10) UNSIGNED NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `date_of_birth` date DEFAULT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone_code` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `country_code` varchar(3) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `profile_image_url` text COLLATE utf8mb4_unicode_ci,
  `user_type` enum('guest','host','admin') COLLATE utf8mb4_unicode_ci DEFAULT 'guest',
  `stripe_customer_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `email_verified` tinyint(1) DEFAULT '0',
  `clerk_user_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Clerk user id for social login',
  `google_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Google OAuth subject id',
  `auth_provider` enum('email_otp','clerk_google') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'email_otp',
  `general_notifications` tinyint(1) DEFAULT '1',
  `marketing_notifications` tinyint(1) DEFAULT '1',
  `preferred_locale` varchar(5) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Guest site language (en, es): language of guest emails; NULL = English',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `email`, `full_name`, `date_of_birth`, `phone`, `phone_code`, `country_code`, `profile_image_url`, `user_type`, `stripe_customer_id`, `is_active`, `email_verified`, `general_notifications`, `marketing_notifications`, `created_at`, `updated_at`) VALUES
(7, 'axgoomez@gmail.com', 'Alex Gomez', '1993-08-19', '4741400363', '+52', 'MX', NULL, 'guest', 'cus_U8IrCqWBk7cZ6s', 1, 1, 1, 1, '2026-02-14 04:18:03', '2026-03-12 05:57:48'),
(26, 'tonatiuh.gom@gmail.com', 'Alex Gómez', '1978-03-17', '5057475632', '+1', 'US', NULL, 'guest', 'cus_UAX44X4BXYgqJB', 1, 1, 1, 1, '2026-03-18 04:45:30', '2026-03-18 04:46:52'),
(27, 'lesliegcardona@gmail.com', 'Leslie González', '1988-03-17', '5059635412', '+1', 'US', NULL, 'guest', 'cus_UAXuFwHwhCvgkg', 1, 0, 1, 1, '2026-03-18 05:35:23', '2026-03-18 05:38:30'),
(29, 'seanmoustakas@gmail.com', 'Sean ', '1981-06-08', '7143575714', NULL, 'US', NULL, 'guest', NULL, 1, 0, 1, 1, '2026-03-23 19:15:28', '2026-04-21 04:39:03'),
(100, 'test@docknow.com', 'Jack Sparrow', '1969-06-09', '3055550001', '+1', 'US', 'https://upload.wikimedia.org/wikipedia/en/thumb/2/27/Captain_Jack_Sparrow.jpg/220px-Captain_Jack_Sparrow.jpg', 'guest', 'cus_UEV6Xs8gSvJNdW', 1, 1, 1, 1, '2026-03-28 00:19:40', '2026-03-28 19:00:21'),
(101, 'alex@disruptinglabs.com', 'Alex Gomez', '1985-04-23', NULL, '+1', 'US', NULL, 'guest', NULL, 1, 0, 1, 1, '2026-04-23 20:22:19', '2026-04-23 20:22:19'),
(102, 'dev@regalameuncafe.com', 'Alex Gómez ', '1988-04-23', NULL, '+1', 'US', NULL, 'guest', NULL, 1, 0, 1, 1, '2026-04-23 20:30:35', '2026-04-23 20:30:35'),
(103, 'cesar@optimum-financial-group.com', 'Cesar Gomez ', '1978-08-26', '9513783429', '+1', 'US', NULL, 'guest', NULL, 1, 0, 1, 1, '2026-05-05 04:13:03', '2026-05-05 04:13:03'),
(104, 'markabruno0123@gmail.com', 'Mark Bruno ', '1971-01-23', NULL, '+1', 'US', NULL, 'guest', NULL, 1, 0, 1, 1, '2026-06-02 02:58:17', '2026-06-02 02:58:17'),
(105, 'jakekeliikoa@gmail.com', 'Jacob Keliikoa', '2001-06-01', '4422643834', '+1', 'US', NULL, 'guest', NULL, 1, 0, 1, 1, '2026-06-02 03:00:30', '2026-06-02 03:00:30'),
(106, 'danishines47@gmail.com', 'Danielle Keliikoa', '1973-03-01', '9493070804', '+1', 'US', NULL, 'guest', NULL, 1, 0, 1, 1, '2026-06-02 03:31:37', '2026-06-02 03:31:37'),
(107, 'gregrichards@ecomizeusa.com', 'Michael Gregory Richards ', '1964-12-27', '4109164108', '+1', 'US', NULL, 'guest', NULL, 1, 0, 1, 1, '2026-06-23 21:08:52', '2026-06-23 21:08:52'),
(108, 'mikael.spangberg@defenv.com', 'Mikael Spangberg ', '1961-11-15', '8604789658', '+1', 'US', NULL, 'guest', NULL, 1, 0, 1, 1, '2026-07-03 19:43:28', '2026-07-03 19:43:28'),
(109, 'ryanmbolduk@gmail.com', 'Ryan', '1986-11-01', NULL, '+1', 'US', NULL, 'guest', NULL, 1, 0, 1, 1, '2026-07-12 02:23:30', '2026-07-12 02:23:30');

-- --------------------------------------------------------

--
-- Table structure for table `user_notifications`
--

CREATE TABLE `user_notifications` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `event_key` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `body` text COLLATE utf8mb4_unicode_ci,
  `link_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `booking_id` int(10) UNSIGNED DEFAULT NULL,
  `read_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Guest in-app notifications';

-- --------------------------------------------------------

--
-- Table structure for table `user_sessions`
--

CREATE TABLE `user_sessions` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `verification_code` varchar(6) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_verified` tinyint(1) DEFAULT '0',
  `failed_attempts` tinyint UNSIGNED NOT NULL DEFAULT '0' COMMENT 'wrong guesses; code locks at 5',
  `expires_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `user_sessions`
--

INSERT INTO `user_sessions` (`id`, `user_id`, `verification_code`, `is_verified`, `expires_at`, `created_at`) VALUES
(23, 7, '657798', 1, '2026-02-14 04:18:33', '2026-02-14 04:18:03'),
(24, 7, '766860', 1, '2026-02-14 05:54:08', '2026-02-14 05:53:53'),
(25, 7, '909805', 1, '2026-02-16 21:01:10', '2026-02-16 21:00:47'),
(26, 7, '843596', 1, '2026-02-16 21:15:43', '2026-02-16 21:15:32'),
(27, 7, '630492', 1, '2026-02-18 02:03:03', '2026-02-18 02:02:46'),
(28, 7, '511304', 1, '2026-02-18 02:07:09', '2026-02-18 02:06:56'),
(29, 7, '832118', 1, '2026-02-18 02:52:47', '2026-02-18 02:52:32'),
(30, 7, '537161', 1, '2026-02-18 05:36:09', '2026-02-18 05:35:58'),
(31, 7, '375775', 1, '2026-02-18 05:47:34', '2026-02-18 05:47:21'),
(32, 7, '555124', 1, '2026-02-18 06:13:32', '2026-02-18 06:13:20'),
(33, 7, '147914', 1, '2026-02-27 02:14:50', '2026-02-27 02:14:35'),
(34, 7, '599211', 1, '2026-02-27 23:33:08', '2026-02-27 23:32:54'),
(35, 7, '401111', 1, '2026-02-27 23:41:44', '2026-02-27 23:41:31'),
(36, 7, '376420', 1, '2026-03-12 02:11:58', '2026-03-12 02:11:40'),
(37, 7, '227855', 1, '2026-03-12 05:49:02', '2026-03-12 05:48:47'),
(38, 7, '912474', 1, '2026-03-13 20:59:53', '2026-03-13 20:59:21'),
(39, 7, '624048', 1, '2026-03-13 21:35:10', '2026-03-13 21:34:45'),
(40, 7, '923187', 1, '2026-03-13 22:37:02', '2026-03-13 22:36:46'),
(41, 7, '456505', 1, '2026-03-17 23:29:16', '2026-03-17 23:29:00'),
(42, 7, '701487', 1, '2026-03-17 23:43:29', '2026-03-17 23:43:15'),
(43, 7, '549081', 0, '2026-03-18 06:22:21', '2026-03-18 00:07:21'),
(44, 7, '907633', 1, '2026-03-18 00:08:13', '2026-03-18 00:07:52'),
(45, 7, '199517', 1, '2026-03-18 00:37:07', '2026-03-18 00:36:53'),
(63, 26, '452475', 1, '2026-03-18 04:45:44', '2026-03-18 04:45:32'),
(64, 27, '618721', 1, '2026-03-18 05:35:51', '2026-03-18 05:35:24'),
(65, 28, '977251', 1, '2026-03-19 19:33:03', '2026-03-19 19:32:33'),
(66, 29, '692090', 1, '2026-03-23 19:16:58', '2026-03-23 19:15:31'),
(67, 7, '921803', 0, '2026-03-26 03:00:17', '2026-03-26 02:45:17'),
(68, 7, '661110', 0, '2026-03-26 03:00:53', '2026-03-26 02:45:53'),
(69, 7, '544831', 1, '2026-03-27 23:42:26', '2026-03-27 23:42:11'),
(70, 100, '123456', 0, '0000-00-00 00:00:00', '2026-03-28 00:21:12'),
(71, 29, '805657', 1, '2026-03-29 05:52:08', '2026-03-29 05:51:43'),
(72, 29, '989916', 1, '2026-03-29 16:32:16', '2026-03-29 16:28:33'),
(73, 29, '537798', 1, '2026-03-29 18:32:00', '2026-03-29 18:31:11'),
(74, 28, '777889', 1, '2026-04-02 20:33:04', '2026-04-02 20:31:53'),
(75, 100, '123456', 0, '0000-00-00 00:00:00', '2026-04-15 11:54:48'),
(76, 7, '836126', 1, '2026-04-15 23:05:24', '2026-04-15 23:04:22'),
(77, 7, '395914', 1, '2026-04-16 00:07:29', '2026-04-16 00:06:01'),
(78, 7, '819855', 1, '2026-04-16 00:16:18', '2026-04-16 00:15:52'),
(79, 7, '311665', 1, '2026-04-16 00:46:26', '2026-04-16 00:46:14'),
(80, 7, '850885', 1, '2026-04-16 00:47:49', '2026-04-16 00:47:38'),
(81, 7, '420118', 1, '2026-04-16 01:00:10', '2026-04-16 00:59:48'),
(82, 100, '123456', 0, '0000-00-00 00:00:00', '2026-04-16 01:20:42'),
(83, 100, '123456', 0, '0000-00-00 00:00:00', '2026-04-16 01:21:27'),
(84, 29, '686397', 1, '2026-04-21 04:37:08', '2026-04-21 04:36:37'),
(85, 100, '123456', 0, '0000-00-00 00:00:00', '2026-04-23 01:57:38'),
(86, 101, '151989', 1, '2026-04-23 20:23:06', '2026-04-23 20:22:22'),
(87, 26, '940022', 0, '2026-04-24 02:44:27', '2026-04-23 20:29:26'),
(88, 102, '483108', 1, '2026-04-23 20:31:03', '2026-04-23 20:30:38'),
(89, 29, '191925', 0, '2026-04-29 11:41:41', '2026-04-29 05:26:40'),
(90, 29, '560712', 1, '2026-04-29 05:27:42', '2026-04-29 05:27:25'),
(91, 100, '123456', 0, '0000-00-00 00:00:00', '2026-05-04 16:21:28'),
(92, 103, '921921', 1, '2026-05-05 04:13:23', '2026-05-05 04:13:06'),
(93, 29, '906732', 1, '2026-05-10 20:45:46', '2026-05-10 20:45:19'),
(94, 28, '469775', 1, '2026-06-01 20:23:32', '2026-06-01 20:22:48'),
(95, 7, '693987', 1, '2026-06-02 02:13:14', '2026-06-02 02:12:56'),
(96, 104, '736239', 1, '2026-06-02 02:59:11', '2026-06-02 02:58:21'),
(97, 105, '366048', 1, '2026-06-02 03:00:45', '2026-06-02 03:00:33'),
(98, 7, '666308', 1, '2026-06-02 03:11:57', '2026-06-02 03:11:41'),
(99, 106, '229951', 1, '2026-06-02 03:32:11', '2026-06-02 03:31:42'),
(100, 107, '768780', 1, '2026-06-23 21:09:31', '2026-06-23 21:08:57'),
(101, 107, '444879', 1, '2026-06-23 21:50:28', '2026-06-23 21:49:46'),
(102, 108, '248416', 0, '2026-07-04 01:58:44', '2026-07-03 19:43:44'),
(103, 7, '850959', 1, '2026-07-07 04:05:11', '2026-07-07 04:04:44'),
(104, 109, '283097', 1, '2026-07-12 02:23:41', '2026-07-12 02:23:32'),
(105, 7, '287815', 1, '2026-07-14 22:35:10', '2026-07-14 22:34:57');

-- --------------------------------------------------------

--
-- Stand-in structure for view `visitor_analytics_summary`
-- (See below for the actual view)
--
CREATE TABLE `visitor_analytics_summary` (
`marina_id` int(10) unsigned
,`marina_name` varchar(255)
,`visit_date` date
,`total_visitors` bigint(21)
,`logged_in_visitors` bigint(21)
,`anonymous_visitors` bigint(21)
,`checkout_started` bigint(21)
,`bookings_completed` bigint(21)
,`checkouts_abandoned` bigint(21)
,`conversion_rate` decimal(26,2)
);

-- --------------------------------------------------------

--
-- Table structure for table `visitor_checkout_events`
--

CREATE TABLE `visitor_checkout_events` (
  `id` int(10) UNSIGNED NOT NULL,
  `session_id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` int(10) UNSIGNED DEFAULT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `slip_id` int(10) UNSIGNED DEFAULT NULL,
  `event_type` enum('checkout_started','boat_selected','details_entered','payment_viewed','payment_attempted','booking_completed','checkout_abandoned') COLLATE utf8mb4_unicode_ci NOT NULL,
  `checkout_step` tinyint(1) DEFAULT NULL COMMENT '1=boat, 2=details, 3=payment, 4=confirmation',
  `check_in_date` date DEFAULT NULL,
  `check_out_date` date DEFAULT NULL,
  `total_amount` decimal(10,2) DEFAULT NULL,
  `abandonment_reason` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Why user left (if tracked)',
  `booking_id` int(10) UNSIGNED DEFAULT NULL COMMENT 'Set if booking completed',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Tracks checkout funnel progress and abandonment';

-- --------------------------------------------------------

--
-- Table structure for table `visitor_interactions`
--

CREATE TABLE `visitor_interactions` (
  `id` int(10) UNSIGNED NOT NULL,
  `session_id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `marina_id` int(10) UNSIGNED DEFAULT NULL,
  `interaction_type` enum('search','filter_applied','map_interaction','slip_clicked','amenity_viewed','photo_viewed','review_read','contact_clicked','share_clicked') COLLATE utf8mb4_unicode_ci NOT NULL,
  `interaction_data` json DEFAULT NULL COMMENT 'Additional context data',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Tracks user engagement and interactions';

-- --------------------------------------------------------


-- --------------------------------------------------------

--
-- Table structure for marketing social publishing
--

CREATE TABLE `marina_social_connections` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `network` enum('facebook','instagram','x','linkedin','tiktok','youtube') COLLATE utf8mb4_unicode_ci NOT NULL,
  `external_account_id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `external_account_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `external_account_avatar_url` text COLLATE utf8mb4_unicode_ci,
  `access_token_enc` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `refresh_token_enc` text COLLATE utf8mb4_unicode_ci,
  `token_expires_at` datetime DEFAULT NULL,
  `scopes` text COLLATE utf8mb4_unicode_ci,
  `status` enum('active','expired','revoked','error') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `last_error` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `connected_by_host_id` int(10) UNSIGNED DEFAULT NULL,
  `metadata_json` json DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_marina_network_account` (`marina_id`,`network`,`external_account_id`),
  KEY `idx_marina_social_marina` (`marina_id`),
  KEY `idx_marina_social_status` (`marina_id`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='OAuth connections for marina social publishing (tokens encrypted at rest)';

CREATE TABLE `marketing_posts` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `caption` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `link_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('draft','pending_approval','scheduled','publishing','published','failed','cancelled') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `scheduled_at` datetime DEFAULT NULL,
  `published_at` datetime DEFAULT NULL,
  `created_by_host_id` int(10) UNSIGNED DEFAULT NULL,
  `approved_by_host_id` int(10) UNSIGNED DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `rejection_note` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `last_error` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_marketing_posts_marina` (`marina_id`),
  KEY `idx_marketing_posts_status` (`marina_id`,`status`),
  KEY `idx_marketing_posts_scheduled` (`status`,`scheduled_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Marina marketing posts (draft / approval / schedule / publish)';

CREATE TABLE `marketing_post_networks` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `post_id` int(10) UNSIGNED NOT NULL,
  `network` enum('facebook','instagram','x','linkedin','tiktok','youtube') COLLATE utf8mb4_unicode_ci NOT NULL,
  `connection_id` int(10) UNSIGNED DEFAULT NULL,
  `status` enum('pending','publishing','published','failed','skipped') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `external_post_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `external_post_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `published_at` datetime DEFAULT NULL,
  `last_error` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `impressions` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `reach` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `likes` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `comments` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `shares` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `engagement_json` json DEFAULT NULL,
  `metrics_synced_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_post_network` (`post_id`,`network`),
  KEY `idx_mpn_status` (`status`),
  KEY `idx_mpn_connection` (`connection_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Per-network publish targets and engagement metrics for a marketing post';

CREATE TABLE `marketing_post_media` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `post_id` int(10) UNSIGNED NOT NULL,
  `media_type` enum('image','video') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'image',
  `cdn_url` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `cdn_path` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mime_type` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `file_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `file_size_bytes` int(10) UNSIGNED DEFAULT NULL,
  `duration_seconds` int(10) UNSIGNED DEFAULT NULL,
  `width` int(10) UNSIGNED DEFAULT NULL,
  `height` int(10) UNSIGNED DEFAULT NULL,
  `sort_order` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mpm_post` (`post_id`,`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='CDN-backed images/videos attached to marketing posts';

-- --------------------------------------------------------

--
-- Table structure for table `visitor_page_views`
--

CREATE TABLE `visitor_page_views` (
  `id` int(10) UNSIGNED NOT NULL,
  `session_id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `marina_id` int(10) UNSIGNED DEFAULT NULL,
  `page_url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `page_type` enum('home','marina_list','marina_detail','checkout','profile','other') COLLATE utf8mb4_unicode_ci DEFAULT 'other',
  `time_spent_seconds` int(10) UNSIGNED DEFAULT '0',
  `viewed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Tracks individual page views within sessions';

-- --------------------------------------------------------

--
-- Table structure for table `visitor_sessions`
--

CREATE TABLE `visitor_sessions` (
  `id` int(10) UNSIGNED NOT NULL,
  `session_id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` int(10) UNSIGNED DEFAULT NULL COMMENT 'NULL if guest, set if logged in',
  `marina_id` int(10) UNSIGNED DEFAULT NULL COMMENT 'Marina being viewed',
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` text COLLATE utf8mb4_unicode_ci,
  `referrer` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `landing_page` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `country_code` varchar(2) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `city` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `device_type` enum('desktop','mobile','tablet') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `browser` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `os` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `started_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_activity_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Tracks all visitor sessions to marina pages';

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_booking_pre_checkout_status`
-- (See below for the actual view)
--
CREATE TABLE `v_booking_pre_checkout_status` (
`booking_id` int(10) unsigned
,`user_id` int(10) unsigned
,`marina_id` int(10) unsigned
,`booking_status` enum('pending','confirmed','cancelled','completed','pending_approval')
,`pre_checkout_completed` tinyint(1)
,`total_required_steps` bigint(21)
,`completed_steps` bigint(21)
,`all_steps_completed` int(1)
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_cancellation_requests_detailed`
-- (See below for the actual view)
--
CREATE TABLE `v_cancellation_requests_detailed` (
`request_id` int(10) unsigned
,`booking_id` int(10) unsigned
,`request_status` enum('pending','approved','rejected')
,`reason` text
,`admin_notes` text
,`refund_amount` decimal(10,2)
,`refund_percentage` decimal(5,2)
,`requested_at` timestamp
,`responded_at` timestamp
,`responded_by` int(10) unsigned
,`check_in_date` date
,`check_out_date` date
,`total_amount` decimal(10,2)
,`booking_status` enum('pending','confirmed','cancelled','completed','pending_approval')
,`marina_id` int(10) unsigned
,`marina_name` varchar(255)
,`marina_slug` varchar(255)
,`marina_city` varchar(255)
,`marina_state` varchar(255)
,`user_id` int(10) unsigned
,`user_name` varchar(255)
,`user_email` varchar(255)
,`user_phone` varchar(20)
,`responder_name` varchar(255)
,`slip_number` varchar(50)
,`boat_name` varchar(255)
,`boat_length` decimal(8,2)
,`days_until_checkin` int(7)
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_host_pre_checkout_overview`
-- (See below for the actual view)
--
CREATE TABLE `v_host_pre_checkout_overview` (
`marina_id` int(10) unsigned
,`marina_name` varchar(255)
,`host_id` int(10) unsigned
,`step_id` int(10) unsigned
,`step_title` varchar(255)
,`step_order` int(10) unsigned
,`total_submissions` bigint(21)
,`completed_submissions` bigint(21)
,`unique_bookings` bigint(21)
,`last_submission_at` timestamp
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_slip_availability`
-- (See below for the actual view)
--
CREATE TABLE `v_slip_availability` (
`slip_id` int(10) unsigned
,`marina_id` int(10) unsigned
,`slip_number` varchar(50)
,`slip_active` tinyint(1)
,`price_per_day` decimal(10,2)
,`active_bookings_count` bigint(21)
,`currently_booked` decimal(23,0)
,`blocked_dates_count` bigint(21)
,`blocked_today` decimal(23,0)
,`availability_status` varchar(9)
);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `amenity_types`
--
ALTER TABLE `amenity_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`);

--
-- Indexes for table `anchorages`
--
ALTER TABLE `anchorages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_marina` (`marina_id`),
  ADD KEY `idx_type` (`anchorage_type_id`),
  ADD KEY `idx_location` (`latitude`,`longitude`);

--
-- Indexes for table `anchorage_types`
--
ALTER TABLE `anchorage_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`);

--
-- Indexes for table `app_versions`
--
ALTER TABLE `app_versions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_platform` (`platform`);

--
-- Indexes for table `blocked_dates`
--
ALTER TABLE `blocked_dates`
  ADD PRIMARY KEY (`id`),
  ADD KEY `created_by` (`created_by`),
  ADD KEY `idx_marina_date` (`marina_id`,`blocked_date`),
  ADD KEY `idx_blocked_dates_slip` (`slip_id`),
  ADD KEY `idx_blocked_dates_date_slip` (`marina_id`,`slip_id`,`blocked_date`);

--
-- Indexes for table `boats`
--
ALTER TABLE `boats`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_owner` (`owner_id`),
  ADD KEY `idx_type` (`boat_type_id`);

--
-- Indexes for table `boat_types`
--
ALTER TABLE `boat_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`),
  ADD KEY `idx_slug` (`slug`);

--
-- Indexes for table `bookings`
--
ALTER TABLE `bookings`
  ADD PRIMARY KEY (`id`),
  ADD KEY `boat_id` (`boat_id`),
  ADD KEY `idx_user` (`user_id`),
  ADD KEY `idx_marina` (`marina_id`),
  ADD KEY `idx_status` (`status`),
  ADD KEY `idx_dates` (`check_in_date`,`check_out_date`),
  ADD KEY `idx_stripe` (`stripe_payment_intent_id`),
  ADD KEY `idx_bookings_slip` (`slip_id`),
  ADD KEY `idx_bookings_date_slip` (`marina_id`,`slip_id`,`check_in_date`,`check_out_date`),
  ADD KEY `idx_pre_checkout_completed` (`pre_checkout_completed`),
  ADD KEY `idx_bookings_updated_at` (`updated_at`),
  ADD KEY `idx_requires_approval` (`requires_approval`,`status`),
  ADD KEY `idx_booking_origin` (`booking_origin`),
  ADD KEY `idx_created_by_host` (`created_by_host_id`);

--
-- Indexes for table `cancellation_requests`
--
ALTER TABLE `cancellation_requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_booking_id` (`booking_id`),
  ADD KEY `idx_user_id` (`user_id`),
  ADD KEY `idx_status` (`status`),
  ADD KEY `idx_status_requested_at` (`status`,`requested_at`),
  ADD KEY `idx_responded_by` (`responded_by`);

--
-- Indexes for table `content_pages`
--
ALTER TABLE `content_pages`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`);

--
-- Indexes for table `coupons`
--
ALTER TABLE `coupons`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`),
  ADD KEY `idx_code` (`code`),
  ADD KEY `idx_marina` (`marina_id`),
  ADD KEY `idx_active` (`is_active`),
  ADD KEY `idx_validity` (`valid_from`,`valid_until`);

--
-- Indexes for table `environment_keys`
--
ALTER TABLE `environment_keys`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `faq_categories`
--
ALTER TABLE `faq_categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`),
  ADD KEY `is_active` (`is_active`),
  ADD KEY `order_index` (`order_index`);

--
-- Indexes for table `faq_questions`
--
ALTER TABLE `faq_questions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`),
  ADD KEY `category_id` (`category_id`),
  ADD KEY `is_active` (`is_active`),
  ADD KEY `is_featured` (`is_featured`),
  ADD KEY `order_index` (`order_index`);

--
-- Indexes for table `fmm_concierge_sessions`
--
ALTER TABLE `fmm_concierge_sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_fmm_session_booking` (`booking_id`),
  ADD KEY `idx_fmm_session_user_marina` (`user_id`,`marina_id`),
  ADD KEY `fk_fmm_session_marina` (`marina_id`);

--
-- Indexes for table `fmm_crew_members`
--
ALTER TABLE `fmm_crew_members`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_fmm_crew_session` (`session_id`);

--
-- Indexes for table `guest_step_submissions`
--
ALTER TABLE `guest_step_submissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_booking_step` (`booking_id`,`step_id`),
  ADD KEY `idx_booking_id` (`booking_id`),
  ADD KEY `idx_step_id` (`step_id`),
  ADD KEY `idx_user_id` (`user_id`),
  ADD KEY `idx_booking_step` (`booking_id`,`step_id`),
  ADD KEY `idx_completed` (`is_completed`),
  ADD KEY `idx_verification_session` (`verification_session_id`);

--
-- Indexes for table `guest_step_uploads`
--
ALTER TABLE `guest_step_uploads`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_submission_id` (`submission_id`),
  ADD KEY `idx_field_id` (`field_id`),
  ADD KEY `idx_submission_field` (`submission_id`,`field_id`),
  ADD KEY `idx_review_status` (`review_status`);

--
-- Indexes for table `guest_step_field_reviews`
--
ALTER TABLE `guest_step_field_reviews`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_submission_field` (`submission_id`,`field_id`),
  ADD KEY `idx_field_id` (`field_id`),
  ADD KEY `idx_review_status` (`review_status`);

--
-- Indexes for table `home_visitors`
--
ALTER TABLE `home_visitors`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_session_id` (`session_id`),
  ADD KEY `idx_visited_at` (`visited_at`),
  ADD KEY `idx_device_type` (`device_type`);

--
-- Indexes for table `hosts`
--
ALTER TABLE `hosts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `is_active` (`is_active`),
  ADD KEY `email_verified` (`email_verified`),
  ADD KEY `idx_marina_id` (`marina_id`),
  ADD KEY `idx_role` (`role`);

--
-- Indexes for table `host_sessions`
--
ALTER TABLE `host_sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `host_id` (`host_id`),
  ADD KEY `is_verified` (`is_verified`),
  ADD KEY `expires_at` (`expires_at`);

--
-- Indexes for table `host_notifications`
--
ALTER TABLE `host_notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_host_notif_host_created` (`host_id`,`created_at`),
  ADD KEY `idx_host_notif_host_unread` (`host_id`,`read_at`),
  ADD KEY `idx_host_notif_booking` (`booking_id`);

--
-- Indexes for table `marinas`
--
ALTER TABLE `marinas`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`),
  ADD KEY `business_type_id` (`business_type_id`),
  ADD KEY `idx_slug` (`slug`),
  ADD KEY `idx_location` (`latitude`,`longitude`),
  ADD KEY `idx_city` (`city`),
  ADD KEY `idx_active` (`is_active`),
  ADD KEY `idx_featured` (`is_featured`),
  ADD KEY `host_id` (`host_id`),
  ADD KEY `idx_directory_only` (`is_directory_only`),
  ADD UNIQUE KEY `uq_marinas_external_listing` (`external_listing_id`),
  ADD KEY `idx_marinas_directory_claim` (`is_directory_only`,`claim_status`);
ALTER TABLE `marinas` ADD FULLTEXT KEY `idx_search` (`name`,`description`,`city`);

--
-- Indexes for table `marina_amenities`
--
ALTER TABLE `marina_amenities`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_marina_amenity` (`marina_id`,`amenity_id`),
  ADD KEY `amenity_id` (`amenity_id`);

--
-- Indexes for table `marina_business_types`
--
ALTER TABLE `marina_business_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`);

--
-- Indexes for table `marina_features`
--
ALTER TABLE `marina_features`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_marina_features` (`marina_id`);

--
-- Indexes for table `marina_hosts`
--
ALTER TABLE `marina_hosts`
  ADD PRIMARY KEY (`host_id`,`marina_id`),
  ADD KEY `idx_mh_marina_id` (`marina_id`);

--
-- Indexes for table `marina_client_profiles`
--
ALTER TABLE `marina_client_profiles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_client_marina` (`user_id`,`marina_id`),
  ADD KEY `idx_mcp_marina` (`marina_id`),
  ADD KEY `idx_mcp_host` (`created_by_host_id`);

--
-- Indexes for table `host_client_import_jobs`
--
ALTER TABLE `host_client_import_jobs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_hcij_host` (`host_id`,`created_at`),
  ADD KEY `idx_hcij_status` (`status`),
  ADD KEY `idx_hcij_marina` (`marina_id`);

--
-- Indexes for table `marina_pre_checkout_steps`
--
ALTER TABLE `marina_pre_checkout_steps`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_marina_id` (`marina_id`),
  ADD KEY `idx_marina_order` (`marina_id`,`step_order`),
  ADD KEY `idx_active` (`is_active`);

--
-- Indexes for table `marina_service_type_pricing`
--
ALTER TABLE `marina_service_type_pricing`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_marina_service_type` (`marina_id`,`service_type`);

--
-- Indexes for table `marina_slip_layouts`
--
ALTER TABLE `marina_slip_layouts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_marina_slip_layout` (`marina_id`),
  ADD KEY `idx_msl_updated_by` (`updated_by_host_id`);

--
-- Indexes for table `marina_docks`
--
ALTER TABLE `marina_docks`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_marina_dock_name` (`marina_id`,`name`),
  ADD KEY `idx_marina_docks_marina` (`marina_id`);

--
-- Indexes for table `moorings`
--
ALTER TABLE `moorings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_marina_mooring` (`marina_id`,`mooring_number`),
  ADD KEY `idx_marina` (`marina_id`),
  ADD KEY `idx_type` (`mooring_type_id`),
  ADD KEY `idx_available` (`is_available`);

--
-- Indexes for table `mooring_types`
--
ALTER TABLE `mooring_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`);

--
-- Indexes for table `points`
--
ALTER TABLE `points`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_marina` (`marina_id`),
  ADD KEY `idx_type` (`point_type_id`),
  ADD KEY `idx_location` (`latitude`,`longitude`),
  ADD KEY `idx_active` (`is_active`);

--
-- Indexes for table `point_types`
--
ALTER TABLE `point_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`);

--
-- Indexes for table `pre_checkout_step_fields`
--
ALTER TABLE `pre_checkout_step_fields`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_step_id` (`step_id`),
  ADD KEY `idx_step_order` (`step_id`,`field_order`);

--
-- Indexes for table `pre_checkout_temp_uploads`
--
ALTER TABLE `pre_checkout_temp_uploads`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_user_marina` (`user_id`,`marina_id`),
  ADD KEY `idx_step_field` (`step_id`,`field_id`),
  ADD KEY `pre_checkout_temp_uploads_ibfk_2` (`marina_id`),
  ADD KEY `pre_checkout_temp_uploads_ibfk_4` (`field_id`);

--
-- Indexes for table `ratings`
--
ALTER TABLE `ratings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_review_category` (`review_id`,`rating_category_id`),
  ADD KEY `idx_review` (`review_id`),
  ADD KEY `idx_category` (`rating_category_id`);

--
-- Indexes for table `rating_categories`
--
ALTER TABLE `rating_categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`);

--
-- Indexes for table `reviews`
--
ALTER TABLE `reviews`
  ADD PRIMARY KEY (`id`),
  ADD KEY `booking_id` (`booking_id`),
  ADD KEY `idx_marina` (`marina_id`),
  ADD KEY `idx_user` (`user_id`),
  ADD KEY `idx_approved` (`is_approved`);

--
-- Indexes for table `seabeds`
--
ALTER TABLE `seabeds`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_marina` (`marina_id`),
  ADD KEY `idx_anchorage` (`anchorage_id`),
  ADD KEY `idx_type` (`seabed_type_id`);

--
-- Indexes for table `seabed_types`
--
ALTER TABLE `seabed_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`);

--
-- Indexes for table `settings`
--
ALTER TABLE `settings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `key` (`key`);

--
-- Indexes for table `slips`
--
ALTER TABLE `slips`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_marina_slip` (`marina_id`,`slip_number`),
  ADD KEY `idx_marina` (`marina_id`),
  ADD KEY `idx_available` (`is_available`),
  ADD KEY `idx_size` (`length_meters`,`width_meters`),
  ADD KEY `idx_slips_dock` (`dock_id`);

--
-- Indexes for table `stripe_identity_verifications`
--
ALTER TABLE `stripe_identity_verifications`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `session_id` (`session_id`),
  ADD UNIQUE KEY `user_step_unique` (`user_id`,`step_id`,`marina_id`),
  ADD KEY `idx_session_id` (`session_id`),
  ADD KEY `idx_user_id` (`user_id`),
  ADD KEY `idx_status` (`status`),
  ADD KEY `step_id` (`step_id`),
  ADD KEY `marina_id` (`marina_id`);

--
-- Indexes for table `support_tickets`
--
ALTER TABLE `support_tickets`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `ticket_number` (`ticket_number`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `status` (`status`),
  ADD KEY `priority` (`priority`),
  ADD KEY `category` (`category`),
  ADD KEY `booking_id` (`booking_id`),
  ADD KEY `assigned_to` (`assigned_to`),
  ADD KEY `idx_support_tickets_chat` (`support_chat_id`);

--
-- Indexes for table `support_ticket_attachments`
--
ALTER TABLE `support_ticket_attachments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `ticket_id` (`ticket_id`),
  ADD KEY `message_id` (`message_id`);

--
-- Indexes for table `support_ticket_messages`
--
ALTER TABLE `support_ticket_messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `ticket_id` (`ticket_id`),
  ADD KEY `sender_type` (`sender_type`),
  ADD KEY `created_at` (`created_at`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `uq_users_clerk_user_id` (`clerk_user_id`),
  ADD KEY `idx_email` (`email`),
  ADD KEY `idx_stripe_customer` (`stripe_customer_id`),
  ADD KEY `idx_user_type` (`user_type`),
  ADD KEY `idx_users_google_id` (`google_id`);

--
-- Indexes for table `user_notifications`
--
ALTER TABLE `user_notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_user_notif_user_created` (`user_id`,`created_at`),
  ADD KEY `idx_user_notif_user_unread` (`user_id`,`read_at`),
  ADD KEY `idx_user_notif_booking` (`booking_id`);

--
-- Indexes for table `user_sessions`
--
ALTER TABLE `user_sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_user_code` (`user_id`,`verification_code`),
  ADD KEY `idx_expires` (`expires_at`),
  ADD KEY `idx_user_created` (`user_id`,`created_at`);

--
-- Indexes for table `visitor_checkout_events`
--
ALTER TABLE `visitor_checkout_events`
  ADD PRIMARY KEY (`id`),
  ADD KEY `session_id_idx` (`session_id`),
  ADD KEY `user_id_idx` (`user_id`),
  ADD KEY `marina_id_idx` (`marina_id`),
  ADD KEY `event_type_idx` (`event_type`),
  ADD KEY `created_at_idx` (`created_at`),
  ADD KEY `booking_id_idx` (`booking_id`),
  ADD KEY `fk_checkout_events_slip` (`slip_id`),
  ADD KEY `idx_checkout_marina_event` (`marina_id`,`event_type`,`created_at`);

--
-- Indexes for table `visitor_interactions`
--
ALTER TABLE `visitor_interactions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `session_id_idx` (`session_id`),
  ADD KEY `marina_id_idx` (`marina_id`),
  ADD KEY `interaction_type_idx` (`interaction_type`),
  ADD KEY `created_at_idx` (`created_at`);

--
-- Indexes for table `visitor_page_views`
--
ALTER TABLE `visitor_page_views`
  ADD PRIMARY KEY (`id`),
  ADD KEY `session_id_idx` (`session_id`),
  ADD KEY `marina_id_idx` (`marina_id`),
  ADD KEY `page_type_idx` (`page_type`),
  ADD KEY `viewed_at_idx` (`viewed_at`),
  ADD KEY `idx_pageviews_marina_type` (`marina_id`,`page_type`,`viewed_at`);

--
-- Indexes for table `visitor_sessions`
--
ALTER TABLE `visitor_sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `session_id_unique` (`session_id`),
  ADD KEY `user_id_idx` (`user_id`),
  ADD KEY `marina_id_idx` (`marina_id`),
  ADD KEY `started_at_idx` (`started_at`),
  ADD KEY `last_activity_at_idx` (`last_activity_at`),
  ADD KEY `idx_sessions_marina_date` (`marina_id`,`started_at`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `amenity_types`
--
ALTER TABLE `amenity_types`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `anchorages`
--
ALTER TABLE `anchorages`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT for table `anchorage_types`
--
ALTER TABLE `anchorage_types`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `app_versions`
--
ALTER TABLE `app_versions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `blocked_dates`
--
ALTER TABLE `blocked_dates`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `boats`
--
ALTER TABLE `boats`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=106;

--
-- AUTO_INCREMENT for table `boat_types`
--
ALTER TABLE `boat_types`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `bookings`
--
ALTER TABLE `bookings`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=37;

--
-- AUTO_INCREMENT for table `cancellation_requests`
--
ALTER TABLE `cancellation_requests`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `content_pages`
--
ALTER TABLE `content_pages`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `coupons`
--
ALTER TABLE `coupons`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `environment_keys`
--
ALTER TABLE `environment_keys`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `faq_categories`
--
ALTER TABLE `faq_categories`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `faq_questions`
--
ALTER TABLE `faq_questions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=24;

--
-- AUTO_INCREMENT for table `fmm_concierge_sessions`
--
ALTER TABLE `fmm_concierge_sessions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `fmm_crew_members`
--
ALTER TABLE `fmm_crew_members`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `guest_step_submissions`
--
ALTER TABLE `guest_step_submissions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `guest_step_uploads`
--
ALTER TABLE `guest_step_uploads`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `guest_step_field_reviews`
--
ALTER TABLE `guest_step_field_reviews`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `home_visitors`
--
ALTER TABLE `home_visitors`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=43;

--
-- AUTO_INCREMENT for table `hosts`
--
ALTER TABLE `hosts`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `host_sessions`
--
ALTER TABLE `host_sessions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=35;

--
-- AUTO_INCREMENT for table `host_notifications`
--
ALTER TABLE `host_notifications`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `marinas`
--
ALTER TABLE `marinas`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=40;

--
-- AUTO_INCREMENT for table `marina_amenities`
--
ALTER TABLE `marina_amenities`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=354;

--
-- AUTO_INCREMENT for table `marina_business_types`
--
ALTER TABLE `marina_business_types`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `marina_features`
--
ALTER TABLE `marina_features`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=46;

--
-- AUTO_INCREMENT for table `marina_client_profiles`
--
ALTER TABLE `marina_client_profiles`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `host_client_import_jobs`
--
ALTER TABLE `host_client_import_jobs`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `marina_pre_checkout_steps`
--
ALTER TABLE `marina_pre_checkout_steps`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `marina_service_type_pricing`
--
ALTER TABLE `marina_service_type_pricing`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=21;

--
-- AUTO_INCREMENT for table `marina_slip_layouts`
--
ALTER TABLE `marina_slip_layouts`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `marina_docks`
--
ALTER TABLE `marina_docks`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `moorings`
--
ALTER TABLE `moorings`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=24;

--
-- AUTO_INCREMENT for table `mooring_types`
--
ALTER TABLE `mooring_types`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `points`
--
ALTER TABLE `points`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=41;

--
-- AUTO_INCREMENT for table `point_types`
--
ALTER TABLE `point_types`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `pre_checkout_step_fields`
--
ALTER TABLE `pre_checkout_step_fields`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `pre_checkout_temp_uploads`
--
ALTER TABLE `pre_checkout_temp_uploads`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `ratings`
--
ALTER TABLE `ratings`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `rating_categories`
--
ALTER TABLE `rating_categories`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `reviews`
--
ALTER TABLE `reviews`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `seabeds`
--
ALTER TABLE `seabeds`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=57;

--
-- AUTO_INCREMENT for table `seabed_types`
--
ALTER TABLE `seabed_types`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `settings`
--
ALTER TABLE `settings`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `slips`
--
ALTER TABLE `slips`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=79;

--
-- AUTO_INCREMENT for table `stripe_identity_verifications`
--
ALTER TABLE `stripe_identity_verifications`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `support_tickets`
--
ALTER TABLE `support_tickets`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `support_ticket_attachments`
--
ALTER TABLE `support_ticket_attachments`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `support_ticket_messages`
--
ALTER TABLE `support_ticket_messages`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=110;

--
-- AUTO_INCREMENT for table `user_notifications`
--
ALTER TABLE `user_notifications`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `user_sessions`
--
ALTER TABLE `user_sessions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=106;

--
-- AUTO_INCREMENT for table `visitor_checkout_events`
--
ALTER TABLE `visitor_checkout_events`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `visitor_interactions`
--
ALTER TABLE `visitor_interactions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `visitor_page_views`
--
ALTER TABLE `visitor_page_views`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `visitor_sessions`
--
ALTER TABLE `visitor_sessions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

-- --------------------------------------------------------

--
-- Structure for view `home_visitor_stats`
--
DROP TABLE IF EXISTS `home_visitor_stats`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `home_visitor_stats`  AS SELECT cast(`home_visitors`.`visited_at` as date) AS `visit_date`, count(0) AS `total_visits`, count(distinct `home_visitors`.`session_id`) AS `unique_visitors`, sum((case when (`home_visitors`.`device_type` = 'desktop') then 1 else 0 end)) AS `desktop_visits`, sum((case when (`home_visitors`.`device_type` = 'mobile') then 1 else 0 end)) AS `mobile_visits`, sum((case when (`home_visitors`.`device_type` = 'tablet') then 1 else 0 end)) AS `tablet_visits`, count(distinct `home_visitors`.`country_code`) AS `countries_count`, count(distinct (case when ((`home_visitors`.`referrer` is not null) and (`home_visitors`.`referrer` <> '')) then `home_visitors`.`referrer` end)) AS `referrer_count` FROM `home_visitors` GROUP BY cast(`home_visitors`.`visited_at` as date) ORDER BY `visit_date` DESC ;

-- --------------------------------------------------------

--
-- Structure for view `visitor_analytics_summary`
--
DROP TABLE IF EXISTS `visitor_analytics_summary`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `visitor_analytics_summary`  AS SELECT `m`.`id` AS `marina_id`, `m`.`name` AS `marina_name`, cast(`vs`.`started_at` as date) AS `visit_date`, count(distinct `vs`.`session_id`) AS `total_visitors`, count(distinct (case when (`vs`.`user_id` is not null) then `vs`.`session_id` end)) AS `logged_in_visitors`, count(distinct (case when isnull(`vs`.`user_id`) then `vs`.`session_id` end)) AS `anonymous_visitors`, count(distinct (case when (`ce`.`event_type` = 'checkout_started') then `ce`.`session_id` end)) AS `checkout_started`, count(distinct (case when (`ce`.`event_type` = 'booking_completed') then `ce`.`session_id` end)) AS `bookings_completed`, count(distinct (case when (`ce`.`event_type` = 'checkout_abandoned') then `ce`.`session_id` end)) AS `checkouts_abandoned`, round(((count(distinct (case when (`ce`.`event_type` = 'booking_completed') then `ce`.`session_id` end)) * 100.0) / nullif(count(distinct (case when (`ce`.`event_type` = 'checkout_started') then `ce`.`session_id` end)),0)),2) AS `conversion_rate` FROM ((`marinas` `m` left join `visitor_sessions` `vs` on((`m`.`id` = `vs`.`marina_id`))) left join `visitor_checkout_events` `ce` on(((`vs`.`session_id` = `ce`.`session_id`) and (`m`.`id` = `ce`.`marina_id`)))) GROUP BY `m`.`id`, `m`.`name`, cast(`vs`.`started_at` as date) ;

-- --------------------------------------------------------

--
-- Structure for view `v_booking_pre_checkout_status`
--
DROP TABLE IF EXISTS `v_booking_pre_checkout_status`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_booking_pre_checkout_status`  AS SELECT `b`.`id` AS `booking_id`, `b`.`user_id` AS `user_id`, `b`.`marina_id` AS `marina_id`, `b`.`status` AS `booking_status`, `b`.`pre_checkout_completed` AS `pre_checkout_completed`, count(distinct `mpcs`.`id`) AS `total_required_steps`, count(distinct (case when (`gss`.`is_completed` = 1) then `gss`.`step_id` end)) AS `completed_steps`, (case when (count(distinct `mpcs`.`id`) = 0) then TRUE when (count(distinct `mpcs`.`id`) = count(distinct (case when (`gss`.`is_completed` = 1) then `gss`.`step_id` end))) then TRUE else FALSE end) AS `all_steps_completed` FROM ((`bookings` `b` left join `marina_pre_checkout_steps` `mpcs` on(((`b`.`marina_id` = `mpcs`.`marina_id`) and (`mpcs`.`is_active` = 1) and (`mpcs`.`is_required` = 1)))) left join `guest_step_submissions` `gss` on(((`b`.`id` = `gss`.`booking_id`) and (`mpcs`.`id` = `gss`.`step_id`)))) GROUP BY `b`.`id`, `b`.`user_id`, `b`.`marina_id`, `b`.`status`, `b`.`pre_checkout_completed` ;

-- --------------------------------------------------------

--
-- Structure for view `v_cancellation_requests_detailed`
--
DROP TABLE IF EXISTS `v_cancellation_requests_detailed`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_cancellation_requests_detailed`  AS SELECT `cr`.`id` AS `request_id`, `cr`.`booking_id` AS `booking_id`, `cr`.`status` AS `request_status`, `cr`.`reason` AS `reason`, `cr`.`admin_notes` AS `admin_notes`, `cr`.`refund_amount` AS `refund_amount`, `cr`.`refund_percentage` AS `refund_percentage`, `cr`.`requested_at` AS `requested_at`, `cr`.`responded_at` AS `responded_at`, `cr`.`responded_by` AS `responded_by`, `b`.`check_in_date` AS `check_in_date`, `b`.`check_out_date` AS `check_out_date`, `b`.`total_amount` AS `total_amount`, `b`.`status` AS `booking_status`, `m`.`id` AS `marina_id`, `m`.`name` AS `marina_name`, `m`.`slug` AS `marina_slug`, `m`.`city` AS `marina_city`, `m`.`state` AS `marina_state`, `u`.`id` AS `user_id`, `u`.`full_name` AS `user_name`, `u`.`email` AS `user_email`, `u`.`phone` AS `user_phone`, `responder`.`full_name` AS `responder_name`, `s`.`slip_number` AS `slip_number`, `boat`.`name` AS `boat_name`, `boat`.`length_meters` AS `boat_length`, (to_days(`b`.`check_in_date`) - to_days(curdate())) AS `days_until_checkin` FROM ((((((`cancellation_requests` `cr` join `bookings` `b` on((`cr`.`booking_id` = `b`.`id`))) join `marinas` `m` on((`b`.`marina_id` = `m`.`id`))) join `users` `u` on((`cr`.`user_id` = `u`.`id`))) left join `users` `responder` on((`cr`.`responded_by` = `responder`.`id`))) left join `slips` `s` on((`b`.`slip_id` = `s`.`id`))) left join `boats` `boat` on((`b`.`boat_id` = `boat`.`id`))) ;

-- --------------------------------------------------------

--
-- Structure for view `v_host_pre_checkout_overview`
--
DROP TABLE IF EXISTS `v_host_pre_checkout_overview`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_host_pre_checkout_overview`  AS SELECT `m`.`id` AS `marina_id`, `m`.`name` AS `marina_name`, `m`.`host_id` AS `host_id`, `mpcs`.`id` AS `step_id`, `mpcs`.`title` AS `step_title`, `mpcs`.`step_order` AS `step_order`, count(distinct `gss`.`id`) AS `total_submissions`, count(distinct (case when (`gss`.`is_completed` = 1) then `gss`.`id` end)) AS `completed_submissions`, count(distinct `gss`.`booking_id`) AS `unique_bookings`, max(`gss`.`updated_at`) AS `last_submission_at` FROM ((`marinas` `m` join `marina_pre_checkout_steps` `mpcs` on((`m`.`id` = `mpcs`.`marina_id`))) left join `guest_step_submissions` `gss` on((`mpcs`.`id` = `gss`.`step_id`))) WHERE (`mpcs`.`is_active` = 1) GROUP BY `m`.`id`, `m`.`name`, `m`.`host_id`, `mpcs`.`id`, `mpcs`.`title`, `mpcs`.`step_order` ORDER BY `m`.`id` ASC, `mpcs`.`step_order` ASC ;

-- --------------------------------------------------------

--
-- Structure for view `v_slip_availability`
--
DROP TABLE IF EXISTS `v_slip_availability`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_slip_availability`  AS SELECT `s`.`id` AS `slip_id`, `s`.`marina_id` AS `marina_id`, `s`.`slip_number` AS `slip_number`, `s`.`is_available` AS `slip_active`, `s`.`price_per_day` AS `price_per_day`, count(distinct `b`.`id`) AS `active_bookings_count`, sum((case when ((`b`.`status` in ('confirmed','pending')) and (curdate() between `b`.`check_in_date` and `b`.`check_out_date`)) then 1 else 0 end)) AS `currently_booked`, count(distinct `bd`.`id`) AS `blocked_dates_count`, sum((case when (`bd`.`blocked_date` = curdate()) then 1 else 0 end)) AS `blocked_today`, (case when (`s`.`is_available` = 0) then 'inactive' when (sum((case when (`bd`.`blocked_date` = curdate()) then 1 else 0 end)) > 0) then 'blocked' when (sum((case when ((`b`.`status` in ('confirmed','pending')) and (curdate() between `b`.`check_in_date` and `b`.`check_out_date`)) then 1 else 0 end)) > 0) then 'booked' else 'available' end) AS `availability_status` FROM ((`slips` `s` left join `bookings` `b` on(((`s`.`id` = `b`.`slip_id`) and (`b`.`status` in ('confirmed','pending'))))) left join `blocked_dates` `bd` on(((`bd`.`slip_id` = `s`.`id`) or (isnull(`bd`.`slip_id`) and (`bd`.`marina_id` = `s`.`marina_id`))))) GROUP BY `s`.`id`, `s`.`marina_id`, `s`.`slip_number`, `s`.`is_available`, `s`.`price_per_day` ;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `anchorages`
--
ALTER TABLE `anchorages`
  ADD CONSTRAINT `anchorages_ibfk_1` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `anchorages_ibfk_2` FOREIGN KEY (`anchorage_type_id`) REFERENCES `anchorage_types` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `blocked_dates`
--
ALTER TABLE `blocked_dates`
  ADD CONSTRAINT `blocked_dates_ibfk_1` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `blocked_dates_ibfk_2` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `blocked_dates_ibfk_3` FOREIGN KEY (`slip_id`) REFERENCES `slips` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `boats`
--
ALTER TABLE `boats`
  ADD CONSTRAINT `boats_ibfk_1` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `boats_ibfk_2` FOREIGN KEY (`boat_type_id`) REFERENCES `boat_types` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `bookings`
--
ALTER TABLE `bookings`
  ADD CONSTRAINT `bookings_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `bookings_ibfk_2` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `bookings_ibfk_3` FOREIGN KEY (`boat_id`) REFERENCES `boats` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `bookings_ibfk_4` FOREIGN KEY (`slip_id`) REFERENCES `slips` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_bookings_created_by_host` FOREIGN KEY (`created_by_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `cancellation_requests`
--
ALTER TABLE `cancellation_requests`
  ADD CONSTRAINT `fk_cancellation_requests_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_cancellation_requests_responder` FOREIGN KEY (`responded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_cancellation_requests_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `coupons`
--
ALTER TABLE `coupons`
  ADD CONSTRAINT `coupons_ibfk_1` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `faq_questions`
--
ALTER TABLE `faq_questions`
  ADD CONSTRAINT `faq_questions_category_fk` FOREIGN KEY (`category_id`) REFERENCES `faq_categories` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `fmm_concierge_sessions`
--
ALTER TABLE `fmm_concierge_sessions`
  ADD CONSTRAINT `fk_fmm_session_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_fmm_session_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_fmm_session_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `fmm_crew_members`
--
ALTER TABLE `fmm_crew_members`
  ADD CONSTRAINT `fk_fmm_crew_session` FOREIGN KEY (`session_id`) REFERENCES `fmm_concierge_sessions` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `guest_step_submissions`
--
ALTER TABLE `guest_step_submissions`
  ADD CONSTRAINT `guest_step_submissions_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `guest_step_submissions_ibfk_2` FOREIGN KEY (`step_id`) REFERENCES `marina_pre_checkout_steps` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `guest_step_submissions_ibfk_3` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `guest_step_uploads`
--
ALTER TABLE `guest_step_uploads`
  ADD CONSTRAINT `guest_step_uploads_ibfk_1` FOREIGN KEY (`submission_id`) REFERENCES `guest_step_submissions` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `guest_step_uploads_ibfk_2` FOREIGN KEY (`field_id`) REFERENCES `pre_checkout_step_fields` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `guest_step_field_reviews`
--
ALTER TABLE `guest_step_field_reviews`
  ADD CONSTRAINT `guest_step_field_reviews_ibfk_1` FOREIGN KEY (`submission_id`) REFERENCES `guest_step_submissions` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `guest_step_field_reviews_ibfk_2` FOREIGN KEY (`field_id`) REFERENCES `pre_checkout_step_fields` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `hosts`
--
ALTER TABLE `hosts`
  ADD CONSTRAINT `hosts_ibfk_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `host_sessions`
--
ALTER TABLE `host_sessions`
  ADD CONSTRAINT `host_sessions_ibfk_1` FOREIGN KEY (`host_id`) REFERENCES `hosts` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `marinas`
--
ALTER TABLE `marinas`
  ADD CONSTRAINT `marinas_ibfk_2` FOREIGN KEY (`business_type_id`) REFERENCES `marina_business_types` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `marinas_ibfk_host` FOREIGN KEY (`host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `marina_amenities`
--
ALTER TABLE `marina_amenities`
  ADD CONSTRAINT `marina_amenities_ibfk_1` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `marina_amenities_ibfk_2` FOREIGN KEY (`amenity_id`) REFERENCES `amenity_types` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `marina_features`
--
ALTER TABLE `marina_features`
  ADD CONSTRAINT `marina_features_ibfk_1` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `marina_hosts`
--
ALTER TABLE `marina_hosts`
  ADD CONSTRAINT `fk_mh_host` FOREIGN KEY (`host_id`) REFERENCES `hosts` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mh_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `marina_client_profiles`
--
ALTER TABLE `marina_client_profiles`
  ADD CONSTRAINT `fk_mcp_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mcp_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mcp_host` FOREIGN KEY (`created_by_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `host_client_import_jobs`
--
ALTER TABLE `host_client_import_jobs`
  ADD CONSTRAINT `fk_hcij_host` FOREIGN KEY (`host_id`) REFERENCES `hosts` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_hcij_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `marina_pre_checkout_steps`
--
ALTER TABLE `marina_pre_checkout_steps`
  ADD CONSTRAINT `marina_pre_checkout_steps_ibfk_1` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `marina_service_type_pricing`
--
ALTER TABLE `marina_service_type_pricing`
  ADD CONSTRAINT `fk_mstp_marina_id` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `marina_slip_layouts`
--
ALTER TABLE `marina_slip_layouts`
  ADD CONSTRAINT `fk_msl_host` FOREIGN KEY (`updated_by_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_msl_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `marina_docks`
--
ALTER TABLE `marina_docks`
  ADD CONSTRAINT `fk_marina_docks_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `moorings`
--
ALTER TABLE `moorings`
  ADD CONSTRAINT `moorings_ibfk_1` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `moorings_ibfk_2` FOREIGN KEY (`mooring_type_id`) REFERENCES `mooring_types` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `points`
--
ALTER TABLE `points`
  ADD CONSTRAINT `points_ibfk_1` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `points_ibfk_2` FOREIGN KEY (`point_type_id`) REFERENCES `point_types` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `pre_checkout_step_fields`
--
ALTER TABLE `pre_checkout_step_fields`
  ADD CONSTRAINT `pre_checkout_step_fields_ibfk_1` FOREIGN KEY (`step_id`) REFERENCES `marina_pre_checkout_steps` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `pre_checkout_temp_uploads`
--
ALTER TABLE `pre_checkout_temp_uploads`
  ADD CONSTRAINT `pre_checkout_temp_uploads_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `pre_checkout_temp_uploads_ibfk_2` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `pre_checkout_temp_uploads_ibfk_3` FOREIGN KEY (`step_id`) REFERENCES `marina_pre_checkout_steps` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `pre_checkout_temp_uploads_ibfk_4` FOREIGN KEY (`field_id`) REFERENCES `pre_checkout_step_fields` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `ratings`
--
ALTER TABLE `ratings`
  ADD CONSTRAINT `ratings_ibfk_1` FOREIGN KEY (`review_id`) REFERENCES `reviews` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `ratings_ibfk_2` FOREIGN KEY (`rating_category_id`) REFERENCES `rating_categories` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `reviews`
--
ALTER TABLE `reviews`
  ADD CONSTRAINT `reviews_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `reviews_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `reviews_ibfk_3` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `seabeds`
--
ALTER TABLE `seabeds`
  ADD CONSTRAINT `seabeds_ibfk_1` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `seabeds_ibfk_2` FOREIGN KEY (`anchorage_id`) REFERENCES `anchorages` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `seabeds_ibfk_3` FOREIGN KEY (`seabed_type_id`) REFERENCES `seabed_types` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `slips`
--
ALTER TABLE `slips`
  ADD CONSTRAINT `slips_ibfk_1` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_slips_dock` FOREIGN KEY (`dock_id`) REFERENCES `marina_docks` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `stripe_identity_verifications`
--
ALTER TABLE `stripe_identity_verifications`
  ADD CONSTRAINT `stripe_identity_verifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `stripe_identity_verifications_ibfk_2` FOREIGN KEY (`step_id`) REFERENCES `marina_pre_checkout_steps` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `stripe_identity_verifications_ibfk_3` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `support_tickets`
--
ALTER TABLE `support_tickets`
  ADD CONSTRAINT `support_tickets_booking_fk` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `support_tickets_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `support_ticket_attachments`
--
ALTER TABLE `support_ticket_attachments`
  ADD CONSTRAINT `support_ticket_attachments_message_fk` FOREIGN KEY (`message_id`) REFERENCES `support_ticket_messages` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `support_ticket_attachments_ticket_fk` FOREIGN KEY (`ticket_id`) REFERENCES `support_tickets` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `support_ticket_messages`
--
ALTER TABLE `support_ticket_messages`
  ADD CONSTRAINT `support_ticket_messages_ticket_fk` FOREIGN KEY (`ticket_id`) REFERENCES `support_tickets` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `user_sessions`
--
ALTER TABLE `user_sessions`
  ADD CONSTRAINT `user_sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `visitor_checkout_events`
--
ALTER TABLE `visitor_checkout_events`
  ADD CONSTRAINT `fk_checkout_events_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_checkout_events_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_checkout_events_session` FOREIGN KEY (`session_id`) REFERENCES `visitor_sessions` (`session_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_checkout_events_slip` FOREIGN KEY (`slip_id`) REFERENCES `slips` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_checkout_events_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `visitor_interactions`
--
ALTER TABLE `visitor_interactions`
  ADD CONSTRAINT `fk_interactions_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_interactions_session` FOREIGN KEY (`session_id`) REFERENCES `visitor_sessions` (`session_id`) ON DELETE CASCADE;

--
-- Constraints for table `visitor_page_views`
--
ALTER TABLE `visitor_page_views`
  ADD CONSTRAINT `fk_page_views_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_page_views_session` FOREIGN KEY (`session_id`) REFERENCES `visitor_sessions` (`session_id`) ON DELETE CASCADE;

--
-- Constraints for table `visitor_sessions`
--
ALTER TABLE `visitor_sessions`
  ADD CONSTRAINT `fk_visitor_sessions_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_visitor_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Table structure for table `mcp_oauth_clients`
--

CREATE TABLE `mcp_oauth_clients` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `client_id` VARCHAR(128) NOT NULL,
  `client_secret_hash` VARCHAR(255) DEFAULT NULL COMMENT 'NULL = public client (PKCE)',
  `client_name` VARCHAR(255) DEFAULT NULL,
  `redirect_uris_json` JSON NOT NULL,
  `grant_types_json` JSON DEFAULT NULL,
  `token_endpoint_auth_method` VARCHAR(64) NOT NULL DEFAULT 'none',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_mcp_oauth_clients_client_id` (`client_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Table structure for table `mcp_oauth_codes`
--

CREATE TABLE `mcp_oauth_codes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code_hash` VARCHAR(64) NOT NULL,
  `client_id` VARCHAR(128) NOT NULL,
  `host_id` INT UNSIGNED NOT NULL,
  `redirect_uri` VARCHAR(1000) NOT NULL,
  `code_challenge` VARCHAR(128) NOT NULL,
  `code_challenge_method` VARCHAR(16) NOT NULL DEFAULT 'S256',
  `scopes` VARCHAR(255) NOT NULL DEFAULT 'host_ai.read',
  `resource` VARCHAR(500) DEFAULT NULL,
  `expires_at` DATETIME NOT NULL,
  `consumed_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_mcp_oauth_codes_hash` (`code_hash`),
  KEY `idx_mcp_oauth_codes_host` (`host_id`),
  KEY `idx_mcp_oauth_codes_expires` (`expires_at`),
  CONSTRAINT `fk_mcp_oauth_codes_host` FOREIGN KEY (`host_id`) REFERENCES `hosts`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Table structure for table `mcp_oauth_tokens`
--

CREATE TABLE `mcp_oauth_tokens` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `access_token_hash` VARCHAR(64) NOT NULL,
  `refresh_token_hash` VARCHAR(64) DEFAULT NULL,
  `client_id` VARCHAR(128) NOT NULL,
  `client_name` VARCHAR(255) DEFAULT NULL,
  `host_id` INT UNSIGNED NOT NULL,
  `scopes` VARCHAR(255) NOT NULL DEFAULT 'host_ai.read',
  `resource` VARCHAR(500) DEFAULT NULL,
  `access_expires_at` DATETIME NOT NULL,
  `refresh_expires_at` DATETIME DEFAULT NULL,
  `revoked_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_used_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_mcp_oauth_tokens_access` (`access_token_hash`),
  UNIQUE KEY `uk_mcp_oauth_tokens_refresh` (`refresh_token_hash`),
  KEY `idx_mcp_oauth_tokens_host` (`host_id`),
  KEY `idx_mcp_oauth_tokens_revoked` (`revoked_at`),
  CONSTRAINT `fk_mcp_oauth_tokens_host` FOREIGN KEY (`host_id`) REFERENCES `hosts`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Table structure for table `host_ai_audit_logs`
--

-- Support assistant (20261214_160000_support_assistant.sql)
CREATE TABLE `support_chats` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(24) NOT NULL,
  `actor_type` ENUM('guest', 'host', 'visitor') NOT NULL,
  `channel` ENUM('web','sms','voice') NOT NULL DEFAULT 'web',
  `user_id` INT UNSIGNED DEFAULT NULL,
  `host_id` INT UNSIGNED DEFAULT NULL,
  `visitor_key_hash` CHAR(64) DEFAULT NULL COMMENT 'sha256 of the signed-out visitor key kept in the browser',
  `phone_e164` VARCHAR(20) DEFAULT NULL COMMENT 'Caller / texter number for sms + voice chats',
  `call_sid` VARCHAR(64) DEFAULT NULL COMMENT 'Twilio CallSid for voice chats',
  `phone_line_id` INT DEFAULT NULL COMMENT 'support_phone_lines.id the SMS/call came in on (replies go out from it)',
  `voice_engine` ENUM('classic','natural') DEFAULT NULL COMMENT 'Engine a call used (voice chats)',
  `relay_failed_at` DATETIME DEFAULT NULL COMMENT 'Natural voice failed on this call (circuit breaker)',
  `status` ENUM('active', 'handed_off', 'closed') NOT NULL DEFAULT 'active',
  `title` VARCHAR(200) DEFAULT NULL,
  `locale` VARCHAR(5) DEFAULT NULL,
  `ticket_id` INT UNSIGNED DEFAULT NULL COMMENT 'support_tickets.id once handed off to the team',
  `marina_conversation_id` INT UNSIGNED DEFAULT NULL COMMENT 'marina_conversations.id when routed to a marina',
  `user_message_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `input_tokens` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `output_tokens` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `cache_read_tokens` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `last_message_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_support_chats_public` (`public_id`),
  KEY `idx_support_chats_user` (`user_id`, `last_message_at`),
  KEY `idx_support_chats_host` (`host_id`, `last_message_at`),
  KEY `idx_support_chats_visitor` (`visitor_key_hash`, `last_message_at`),
  KEY `idx_support_chats_status` (`status`, `last_message_at`),
  KEY `idx_support_chats_ticket` (`ticket_id`),
  KEY `idx_support_chats_phone` (`phone_e164`, `channel`, `last_message_at`),
  KEY `idx_support_chats_call` (`call_sid`),
  KEY `idx_support_chats_line` (`phone_line_id`),
  KEY `idx_support_chats_relay_failed` (`relay_failed_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Append-only transcript. `api_content` holds the exact Anthropic content blocks so the
-- conversation replays byte-for-byte (thinking blocks, tool calls, tool results).
--   user      = what the person typed (visible)
--   assistant = model turn (visible when `body` is set)
--   staff     = a DockNow team reply mirrored from the ticket thread (visible)
--   event     = model-only context: tool results, action decisions (hidden)
CREATE TABLE `support_chat_messages` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `chat_id` BIGINT UNSIGNED NOT NULL,
  `external_id` VARCHAR(64) DEFAULT NULL COMMENT 'Twilio MessageSid (dedupes webhook retries)',
  `role` ENUM('user', 'assistant', 'staff', 'event') NOT NULL,
  `body` TEXT DEFAULT NULL,
  `api_content` JSON DEFAULT NULL,
  `meta_json` JSON DEFAULT NULL,
  `model` VARCHAR(100) DEFAULT NULL,
  `input_tokens` INT UNSIGNED DEFAULT NULL,
  `output_tokens` INT UNSIGNED DEFAULT NULL,
  `cache_read_tokens` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_support_chat_messages_chat` (`chat_id`, `id`),
  UNIQUE KEY `uq_support_chat_messages_external` (`external_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Actions the assistant proposes; they run only after the person taps Confirm.
CREATE TABLE `support_chat_actions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(24) NOT NULL,
  `chat_id` BIGINT UNSIGNED NOT NULL,
  `tool_name` VARCHAR(64) NOT NULL,
  `args_json` JSON NOT NULL,
  `preview_json` JSON DEFAULT NULL,
  `status` ENUM('pending', 'confirmed', 'declined', 'expired', 'failed') NOT NULL DEFAULT 'pending',
  `result_json` JSON DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `decided_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_support_chat_actions_public` (`public_id`),
  KEY `idx_support_chat_actions_chat` (`chat_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One row per spoken caller turn: the webhook answers Twilio at once and polls this row
-- while the assistant works (keeps every webhook well under Twilio's 15s limit).
-- DockNow's Twilio support numbers (managed in /admin/support/phone-lines; Twilio keys stay in env)
CREATE TABLE `support_phone_lines` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `phone_e164` VARCHAR(20) NOT NULL COMMENT 'E.164, e.g. +19498765484',
  `twilio_sid` VARCHAR(64) DEFAULT NULL COMMENT 'Twilio IncomingPhoneNumber SID (PN…)',
  `label` VARCHAR(80) DEFAULT NULL COMMENT 'Staff-facing name',
  `default_locale` ENUM('en','es') DEFAULT NULL COMMENT 'Call language; NULL = ask the caller',
  `sms_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `voice_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `voice_engine` ENUM('classic','natural') NOT NULL DEFAULT 'classic' COMMENT 'classic = Gather/Say loop; natural = ConversationRelay (falls back to classic)',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `is_primary` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Number quoted to people and used when a chat has no line',
  `webhooks_connected_at` DATETIME DEFAULT NULL,
  `created_by_host_id` INT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_support_phone_lines_phone` (`phone_e164`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `support_phone_turns` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `chat_id` BIGINT UNSIGNED NOT NULL,
  `call_sid` VARCHAR(64) NOT NULL,
  `user_message_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `status` ENUM('pending','done','failed') NOT NULL DEFAULT 'pending',
  `reply_text` TEXT NULL,
  `end_call` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_support_phone_turns_call` (`call_sid`, `id`),
  KEY `idx_support_phone_turns_chat` (`chat_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Secure prefill links the assistant texts to a marina that wants to join:
-- kind 'new' → /become-a-member?invite=…, kind 'claim' → /discover/<slug>?claim=…
-- The link only prefills; registration review and the claim email code still apply.
CREATE TABLE `marina_onboarding_invites` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `token_hash` CHAR(64) NOT NULL COMMENT 'sha256 of the link token',
  `kind` ENUM('new','claim') NOT NULL DEFAULT 'new',
  `marina_id` INT UNSIGNED NULL DEFAULT NULL COMMENT 'Directory listing to claim (kind=claim)',
  `support_chat_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `contact_name` VARCHAR(255) NOT NULL,
  `contact_email` VARCHAR(255) NULL DEFAULT NULL,
  `contact_phone` VARCHAR(40) NULL DEFAULT NULL,
  `marina_name` VARCHAR(255) NOT NULL,
  `city` VARCHAR(120) NULL DEFAULT NULL,
  `state` VARCHAR(120) NULL DEFAULT NULL,
  `country` VARCHAR(120) NULL DEFAULT NULL,
  `notes` VARCHAR(1000) NULL DEFAULT NULL,
  `locale` VARCHAR(5) NULL DEFAULT NULL,
  `status` ENUM('sent','opened','completed','expired') NOT NULL DEFAULT 'sent',
  `expires_at` DATETIME NOT NULL,
  `opened_at` DATETIME NULL DEFAULT NULL,
  `completed_at` DATETIME NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_marina_onboarding_invites_token` (`token_hash`),
  KEY `idx_marina_onboarding_invites_chat` (`support_chat_id`),
  KEY `idx_marina_onboarding_invites_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `host_ai_audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `host_id` INT UNSIGNED NOT NULL,
  `question` TEXT NOT NULL,
  `context_json` JSON DEFAULT NULL,
  `tools_json` JSON DEFAULT NULL,
  `reply_excerpt` VARCHAR(500) DEFAULT NULL,
  `model` VARCHAR(100) DEFAULT NULL,
  `input_tokens` INT UNSIGNED DEFAULT NULL,
  `output_tokens` INT UNSIGNED DEFAULT NULL,
  `status` ENUM('success', 'failure', 'rate_limited', 'disabled') NOT NULL DEFAULT 'success',
  `error_message` VARCHAR(500) DEFAULT NULL,
  `duration_ms` INT UNSIGNED DEFAULT NULL,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_host_ai_audit_host_created` (`host_id`, `created_at`),
  KEY `idx_host_ai_audit_status_created` (`status`, `created_at`),
  CONSTRAINT `fk_host_ai_audit_host`
    FOREIGN KEY (`host_id`) REFERENCES `hosts`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;


-- --------------------------------------------------------
-- Marina tasks / workflows / reminders (20260922_001000)
-- --------------------------------------------------------

CREATE TABLE `marina_workflows` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `marina_id` INT UNSIGNED DEFAULT NULL COMMENT 'NULL = global default template',
  `scope_key` VARCHAR(40) NOT NULL DEFAULT 'global' COMMENT 'global or m{marina_id} for unique (scope_key, slug)',
  `name` VARCHAR(120) NOT NULL,
  `slug` VARCHAR(80) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `is_default` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_marina_workflows_public` (`public_id`),
  UNIQUE KEY `uq_mw_scope_slug` (`scope_key`, `slug`),
  KEY `idx_marina_workflows_marina` (`marina_id`),
  CONSTRAINT `fk_marina_workflows_marina`
    FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_marina_workflows_creator`
    FOREIGN KEY (`created_by_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_workflow_statuses` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `workflow_id` INT UNSIGNED NOT NULL,
  `key_slug` VARCHAR(64) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `category` ENUM('triage','active','done') NOT NULL DEFAULT 'active',
  `color` VARCHAR(32) DEFAULT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_initial` TINYINT(1) NOT NULL DEFAULT 0,
  `is_terminal` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mw_status_key` (`workflow_id`, `key_slug`),
  KEY `idx_mw_status_order` (`workflow_id`, `sort_order`),
  CONSTRAINT `fk_mw_status_workflow`
    FOREIGN KEY (`workflow_id`) REFERENCES `marina_workflows` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_workflow_transitions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `workflow_id` INT UNSIGNED NOT NULL,
  `from_status_id` INT UNSIGNED NOT NULL,
  `to_status_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(120) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mw_transition` (`workflow_id`, `from_status_id`, `to_status_id`),
  CONSTRAINT `fk_mwt_workflow`
    FOREIGN KEY (`workflow_id`) REFERENCES `marina_workflows` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mwt_from`
    FOREIGN KEY (`from_status_id`) REFERENCES `marina_workflow_statuses` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mwt_to`
    FOREIGN KEY (`to_status_id`) REFERENCES `marina_workflow_statuses` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_task_key_seq` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `prefix` VARCHAR(16) NOT NULL,
  `next_number` INT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_marina_task_key_marina` (`marina_id`),
  UNIQUE KEY `uq_marina_task_key_prefix` (`prefix`),
  CONSTRAINT `fk_marina_task_key_marina`
    FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_tasks` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `task_key` VARCHAR(32) NOT NULL,
  `marina_id` INT UNSIGNED NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `description` MEDIUMTEXT DEFAULT NULL,
  `extra_notes` MEDIUMTEXT DEFAULT NULL,
  `workflow_id` INT UNSIGNED NOT NULL,
  `status_id` INT UNSIGNED NOT NULL,
  `priority` ENUM('none','low','medium','high','urgent') NOT NULL DEFAULT 'medium',
  `assignee_host_id` INT UNSIGNED DEFAULT NULL,
  `reporter_host_id` INT UNSIGNED DEFAULT NULL,
  `parent_task_id` BIGINT UNSIGNED DEFAULT NULL,
  `support_ticket_id` INT UNSIGNED DEFAULT NULL,
  `booking_id` INT UNSIGNED DEFAULT NULL,
  `slip_id` INT UNSIGNED DEFAULT NULL,
  `due_at` DATETIME DEFAULT NULL,
  `start_at` DATETIME DEFAULT NULL,
  `completed_at` DATETIME DEFAULT NULL,
  `cancelled_at` DATETIME DEFAULT NULL,
  `snoozed_until` DATETIME DEFAULT NULL COMMENT 'Skip reminder fires until this time',
  `blocked_reason` VARCHAR(500) DEFAULT NULL,
  `estimate_minutes` INT UNSIGNED DEFAULT NULL,
  `labels_json` JSON DEFAULT NULL,
  `source` ENUM('manual','support_ticket','api','mcp','reminder_flow','system') NOT NULL DEFAULT 'manual',
  `source_ref` VARCHAR(64) DEFAULT NULL,
  `version` INT UNSIGNED NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `deleted_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_marina_tasks_public` (`public_id`),
  UNIQUE KEY `uq_marina_tasks_key` (`task_key`),
  KEY `idx_marina_tasks_marina_status` (`marina_id`, `status_id`),
  KEY `idx_marina_tasks_assignee_due` (`assignee_host_id`, `due_at`),
  KEY `idx_marina_tasks_booking` (`booking_id`),
  KEY `idx_marina_tasks_support` (`support_ticket_id`),
  KEY `idx_marina_tasks_deleted` (`deleted_at`),
  CONSTRAINT `fk_marina_tasks_marina`
    FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_marina_tasks_workflow`
    FOREIGN KEY (`workflow_id`) REFERENCES `marina_workflows` (`id`),
  CONSTRAINT `fk_marina_tasks_status`
    FOREIGN KEY (`status_id`) REFERENCES `marina_workflow_statuses` (`id`),
  CONSTRAINT `fk_marina_tasks_assignee`
    FOREIGN KEY (`assignee_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_marina_tasks_reporter`
    FOREIGN KEY (`reporter_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_marina_tasks_parent`
    FOREIGN KEY (`parent_task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_marina_tasks_support`
    FOREIGN KEY (`support_ticket_id`) REFERENCES `support_tickets` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_marina_tasks_booking`
    FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_task_watchers` (
  `task_id` BIGINT UNSIGNED NOT NULL,
  `host_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`task_id`, `host_id`),
  CONSTRAINT `fk_mtw_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mtw_host`
    FOREIGN KEY (`host_id`) REFERENCES `hosts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_task_checklist_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `title` VARCHAR(500) NOT NULL,
  `is_done` TINYINT(1) NOT NULL DEFAULT 0,
  `required` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `done_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mt_checklist_task` (`task_id`, `sort_order`),
  CONSTRAINT `fk_mt_checklist_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_task_comments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `author_host_id` INT UNSIGNED NOT NULL,
  `body` MEDIUMTEXT NOT NULL,
  `edited_at` DATETIME DEFAULT NULL,
  `deleted_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mt_comments_task` (`task_id`),
  CONSTRAINT `fk_mt_comments_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mt_comments_author`
    FOREIGN KEY (`author_host_id`) REFERENCES `hosts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_task_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `actor_host_id` INT UNSIGNED DEFAULT NULL,
  `event_type` VARCHAR(64) NOT NULL,
  `payload_json` JSON DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mt_events_task` (`task_id`, `id`),
  CONSTRAINT `fk_mt_events_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mt_events_actor`
    FOREIGN KEY (`actor_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_task_links` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `entity_type` VARCHAR(64) NOT NULL,
  `entity_id` VARCHAR(64) NOT NULL,
  `link_role` VARCHAR(32) NOT NULL DEFAULT 'about',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mt_link` (`task_id`, `entity_type`, `entity_id`, `link_role`),
  KEY `idx_mt_links_entity` (`entity_type`, `entity_id`),
  CONSTRAINT `fk_mt_links_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_task_dependencies` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `depends_on_task_id` BIGINT UNSIGNED NOT NULL,
  `dep_type` ENUM('blocks','blocked_by','relates') NOT NULL DEFAULT 'blocks',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mt_dep` (`task_id`, `depends_on_task_id`, `dep_type`),
  CONSTRAINT `fk_mt_dep_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mt_dep_depends`
    FOREIGN KEY (`depends_on_task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_task_attachments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `filename` VARCHAR(255) NOT NULL,
  `original_filename` VARCHAR(255) NOT NULL,
  `mime_type` VARCHAR(120) DEFAULT NULL,
  `size_bytes` INT UNSIGNED DEFAULT 0,
  `file_url` VARCHAR(1000) NOT NULL,
  `uploaded_by_host_id` INT UNSIGNED DEFAULT NULL,
  `deleted_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mt_attach_public` (`public_id`),
  KEY `idx_mt_attach_task` (`task_id`),
  CONSTRAINT `fk_mt_attach_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mt_attach_uploader`
    FOREIGN KEY (`uploaded_by_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_task_reminder_overrides` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `offsets_json` JSON NOT NULL COMMENT 'Minutes relative to due_at, e.g. [-10080,-1440,0,1440]',
  `escalate_after_overdue_minutes` INT UNSIGNED DEFAULT NULL,
  `escalate_to_host_id` INT UNSIGNED DEFAULT NULL,
  `channels_json` JSON DEFAULT NULL COMMENT '["in_app","email"]',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mt_reminder_override_task` (`task_id`),
  CONSTRAINT `fk_mt_reminder_override_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mt_reminder_override_escalate`
    FOREIGN KEY (`escalate_to_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `host_reminder_flows` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `trigger_event` VARCHAR(64) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_hrf_public` (`public_id`),
  KEY `idx_hrf_trigger` (`trigger_event`, `is_active`),
  CONSTRAINT `fk_hrf_creator`
    FOREIGN KEY (`created_by_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `host_reminder_flow_steps` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `flow_id` INT UNSIGNED NOT NULL,
  `step_order` INT NOT NULL DEFAULT 0,
  `step_type` ENUM('send_email','internal_alert') NOT NULL DEFAULT 'send_email',
  `delay_minutes` INT NOT NULL DEFAULT 0 COMMENT 'Relative to attachment schedule base',
  `label` VARCHAR(200) DEFAULT NULL,
  `subject` VARCHAR(500) DEFAULT NULL,
  `body` MEDIUMTEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_hrfs_flow_order` (`flow_id`, `step_order`),
  CONSTRAINT `fk_hrfs_flow`
    FOREIGN KEY (`flow_id`) REFERENCES `host_reminder_flows` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `host_reminder_flow_attachments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `flow_id` INT UNSIGNED NOT NULL,
  `attachable_type` VARCHAR(64) NOT NULL,
  `attachable_id` VARCHAR(64) NOT NULL,
  `status` ENUM('active','paused','completed','cancelled') NOT NULL DEFAULT 'active',
  `context_json` JSON DEFAULT NULL,
  `idempotency_key` VARCHAR(190) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_hrfa_public` (`public_id`),
  UNIQUE KEY `uq_hrfa_idem` (`idempotency_key`),
  KEY `idx_hrfa_attachable` (`attachable_type`, `attachable_id`),
  CONSTRAINT `fk_hrfa_flow`
    FOREIGN KEY (`flow_id`) REFERENCES `host_reminder_flows` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `host_reminder_jobs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `attachment_id` BIGINT UNSIGNED NOT NULL,
  `step_id` INT UNSIGNED NOT NULL,
  `scheduled_for` DATETIME NOT NULL,
  `status` ENUM('pending','sent','skipped','failed') NOT NULL DEFAULT 'pending',
  `channel` ENUM('email','in_app') NOT NULL DEFAULT 'email',
  `dedupe_key` VARCHAR(190) NOT NULL,
  `attempt_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `last_error` VARCHAR(500) DEFAULT NULL,
  `sent_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_hrj_dedupe` (`dedupe_key`),
  KEY `idx_hrj_due` (`status`, `scheduled_for`),
  CONSTRAINT `fk_hrj_attachment`
    FOREIGN KEY (`attachment_id`) REFERENCES `host_reminder_flow_attachments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_hrj_step`
    FOREIGN KEY (`step_id`) REFERENCES `host_reminder_flow_steps` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Marina operations suite (20261016_120000_marina_ops_suite.sql)
-- --------------------------------------------------------

CREATE TABLE `marina_document_counters` (
  `marina_id` INT UNSIGNED NOT NULL,
  `doc_type` VARCHAR(16) NOT NULL COMMENT 'REQ, INV, QUO, PRO, CN, CTR',
  `year` SMALLINT UNSIGNED NOT NULL,
  `last_value` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`marina_id`, `doc_type`, `year`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Sequential document numbers per marina, type and year';

CREATE TABLE `marina_vessel_profiles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `boat_id` INT UNSIGNED NOT NULL,
  `vessel_status` ENUM('unknown','in_marina','away','temporary_exit','departed') NOT NULL DEFAULT 'unknown',
  `entry_date` DATE DEFAULT NULL,
  `expected_exit_date` DATE DEFAULT NULL,
  `flag_country` VARCHAR(64) DEFAULT NULL,
  `hull_color` VARCHAR(64) DEFAULT NULL,
  `engine_details` VARCHAR(255) DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `updated_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mvp_marina_boat` (`marina_id`, `boat_id`),
  KEY `idx_mvp_boat` (`boat_id`),
  CONSTRAINT `fk_mvp_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mvp_boat` FOREIGN KEY (`boat_id`) REFERENCES `boats` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Marina-scoped vessel status and specs (identity lives on boats)';

CREATE TABLE `marina_vessel_records` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `boat_id` INT UNSIGNED NOT NULL,
  `record_type` ENUM('contact','ownership','equipment','authorization') NOT NULL,
  `title` VARCHAR(255) NOT NULL COMMENT 'Contact / owner / equipment / authorized person name',
  `subtitle` VARCHAR(255) DEFAULT NULL COMMENT 'Role, category or scope',
  `email` VARCHAR(255) DEFAULT NULL,
  `phone` VARCHAR(40) DEFAULT NULL,
  `start_date` DATE DEFAULT NULL,
  `end_date` DATE DEFAULT NULL,
  `details` TEXT DEFAULT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mvr_boat_type` (`marina_id`, `boat_id`, `record_type`),
  CONSTRAINT `fk_mvr_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mvr_boat` FOREIGN KEY (`boat_id`) REFERENCES `boats` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Vessel contacts, ownership history, equipment, third-party authorizations';

CREATE TABLE `marina_berth_requests` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `marina_id` INT UNSIGNED NOT NULL,
  `request_number` VARCHAR(32) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `boat_id` INT UNSIGNED NOT NULL,
  `arrival_date` DATE NOT NULL,
  `departure_date` DATE NOT NULL,
  `departure_port` VARCHAR(120) DEFAULT NULL,
  `arrival_port` VARCHAR(120) DEFAULT NULL,
  `channel` ENUM('phone','email','website','walk_in','whatsapp','other') NOT NULL DEFAULT 'other',
  `status` ENUM('pending','confirmed','waitlisted','declined','expired') NOT NULL DEFAULT 'pending',
  `utilities_json` JSON DEFAULT NULL COMMENT '["electricity","water",...]',
  `services_json` JSON DEFAULT NULL COMMENT 'Snapshot [{addonId,name,basis,unitPrice,quantity,total}]',
  `berth_price_per_day` DECIMAL(10,2) DEFAULT NULL,
  `quoted_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `payment_status` ENUM('unpaid','deposit','paid') NOT NULL DEFAULT 'unpaid',
  `payment_method` VARCHAR(32) DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `internal_notes` TEXT DEFAULT NULL,
  `decline_reason` VARCHAR(500) DEFAULT NULL,
  `booking_id` INT UNSIGNED DEFAULT NULL COMMENT 'First booking created from this request',
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `decided_by_host_id` INT UNSIGNED DEFAULT NULL,
  `decided_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mbr_public` (`public_id`),
  UNIQUE KEY `uq_mbr_number` (`marina_id`, `request_number`),
  KEY `idx_mbr_marina_status` (`marina_id`, `status`, `arrival_date`),
  KEY `idx_mbr_user` (`user_id`),
  KEY `idx_mbr_boat` (`boat_id`),
  CONSTRAINT `fk_mbr_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mbr_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Host CRM berth requests (intake pipeline before a booking exists)';

CREATE TABLE `marina_berth_request_assignments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_id` INT UNSIGNED NOT NULL,
  `slip_id` INT UNSIGNED NOT NULL,
  `from_date` DATE NOT NULL COMMENT 'First night',
  `to_date` DATE NOT NULL COMMENT 'Check-out day (exclusive)',
  `booking_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mbra_request` (`request_id`),
  KEY `idx_mbra_slip_dates` (`slip_id`, `from_date`, `to_date`),
  CONSTRAINT `fk_mbra_request` FOREIGN KEY (`request_id`) REFERENCES `marina_berth_requests` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mbra_slip` FOREIGN KEY (`slip_id`) REFERENCES `slips` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mbra_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Berth segments for a request; several rows = split stay';

CREATE TABLE `marina_berth_request_documents` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `status` ENUM('requested','received','approved','rejected') NOT NULL DEFAULT 'requested',
  `message` TEXT DEFAULT NULL,
  `notify_email` TINYINT(1) NOT NULL DEFAULT 0,
  `notify_sms` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Stored for when an SMS provider is configured',
  `emailed_at` DATETIME DEFAULT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mbrd_request` (`request_id`),
  CONSTRAINT `fk_mbrd_request` FOREIGN KEY (`request_id`) REFERENCES `marina_berth_requests` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Documents requested from the client for a berth request';

CREATE TABLE `marina_invoices` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `marina_id` INT UNSIGNED NOT NULL,
  `doc_type` ENUM('invoice','quote','proforma','credit_note') NOT NULL DEFAULT 'invoice',
  `doc_number` VARCHAR(32) DEFAULT NULL COMMENT 'Assigned when issued; drafts have none',
  `status` ENUM('draft','scheduled','sent','accepted','partially_paid','paid','void') NOT NULL DEFAULT 'draft',
  `source` ENUM('manual','booking','request','contract') NOT NULL DEFAULT 'manual',
  `user_id` INT UNSIGNED NOT NULL,
  `boat_id` INT UNSIGNED DEFAULT NULL,
  `booking_id` INT UNSIGNED DEFAULT NULL,
  `request_id` INT UNSIGNED DEFAULT NULL,
  `contract_id` INT UNSIGNED DEFAULT NULL,
  `currency_code` CHAR(3) NOT NULL DEFAULT 'USD',
  `issue_date` DATE DEFAULT NULL,
  `due_date` DATE DEFAULT NULL,
  `scheduled_send_on` DATE DEFAULT NULL COMMENT 'Issued + emailed when due (processed lazily)',
  `subtotal` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `discount_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `tax_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `amount_paid` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `notes` TEXT DEFAULT NULL COMMENT 'Printed on the document',
  `internal_notes` TEXT DEFAULT NULL,
  `sent_at` DATETIME DEFAULT NULL,
  `paid_at` DATETIME DEFAULT NULL,
  `voided_at` DATETIME DEFAULT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mi_public` (`public_id`),
  UNIQUE KEY `uq_mi_number` (`marina_id`, `doc_number`),
  KEY `idx_mi_marina_status` (`marina_id`, `status`, `due_date`),
  KEY `idx_mi_user` (`user_id`),
  KEY `idx_mi_booking` (`booking_id`),
  KEY `idx_mi_scheduled` (`status`, `scheduled_send_on`),
  CONSTRAINT `fk_mi_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mi_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mi_request` FOREIGN KEY (`request_id`) REFERENCES `marina_berth_requests` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Marina billing documents: invoices, quotes, proformas, credit notes';

CREATE TABLE `marina_invoice_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `invoice_id` INT UNSIGNED NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `description` VARCHAR(255) NOT NULL,
  `quantity` DECIMAL(12,3) NOT NULL DEFAULT 1.000,
  `unit_label` VARCHAR(32) DEFAULT NULL,
  `unit_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `discount_percent` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `tax_rate` DECIMAL(6,4) NOT NULL DEFAULT 0.0000 COMMENT '0.16 = 16%',
  `line_subtotal` DECIMAL(12,2) NOT NULL DEFAULT 0.00 COMMENT 'After discount, before tax',
  `line_tax` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `line_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  KEY `idx_mii_invoice` (`invoice_id`, `sort_order`),
  CONSTRAINT `fk_mii_invoice` FOREIGN KEY (`invoice_id`) REFERENCES `marina_invoices` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_invoice_payments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `invoice_id` INT UNSIGNED NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `method` ENUM('cash','card','transfer','check','stripe','other') NOT NULL DEFAULT 'other',
  `reference` VARCHAR(120) DEFAULT NULL,
  `paid_on` DATE NOT NULL,
  `batch_ref` VARCHAR(40) DEFAULT NULL COMMENT 'Set when recorded via batch collection',
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mip_invoice` (`invoice_id`),
  CONSTRAINT `fk_mip_invoice` FOREIGN KEY (`invoice_id`) REFERENCES `marina_invoices` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_contracts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `marina_id` INT UNSIGNED NOT NULL,
  `contract_number` VARCHAR(32) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `boat_id` INT UNSIGNED NOT NULL,
  `slip_id` INT UNSIGNED DEFAULT NULL,
  `status` ENUM('draft','booked','active','ended','cancelled') NOT NULL DEFAULT 'draft',
  `contract_type` ENUM('annual','seasonal','monthly','custom') NOT NULL DEFAULT 'annual',
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `price_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `billing_cycle` ENUM('one_time','monthly','quarterly','annual') NOT NULL DEFAULT 'one_time',
  `language` VARCHAR(8) NOT NULL DEFAULT 'en',
  `policy_note` VARCHAR(255) DEFAULT NULL,
  `contract_notes` MEDIUMTEXT DEFAULT NULL COMMENT 'Shown on the contract / invoices',
  `internal_notes` MEDIUMTEXT DEFAULT NULL COMMENT 'Staff only',
  `contract_date` DATE DEFAULT NULL,
  `signed_by_host_id` INT UNSIGNED DEFAULT NULL,
  `booking_id` INT UNSIGNED DEFAULT NULL COMMENT 'CRM booking reserving the slip',
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mc_public` (`public_id`),
  UNIQUE KEY `uq_mc_number` (`marina_id`, `contract_number`),
  KEY `idx_mc_marina_status` (`marina_id`, `status`, `start_date`),
  KEY `idx_mc_user` (`user_id`),
  KEY `idx_mc_slip` (`slip_id`),
  CONSTRAINT `fk_mc_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mc_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Long-term berth contracts (annual, seasonal, monthly)';

CREATE TABLE `marina_contract_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `contract_id` INT UNSIGNED NOT NULL,
  `host_id` INT UNSIGNED DEFAULT NULL,
  `event_type` VARCHAR(48) NOT NULL COMMENT 'created, updated, status_changed, email_sent, temporary_exit, ...',
  `payload_json` JSON DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mce_contract` (`contract_id`, `created_at`),
  CONSTRAINT `fk_mce_contract` FOREIGN KEY (`contract_id`) REFERENCES `marina_contracts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Contract audit trail';

CREATE TABLE `marina_contract_reminders` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `contract_id` INT UNSIGNED NOT NULL,
  `remind_on` DATE NOT NULL,
  `message` VARCHAR(500) NOT NULL,
  `is_done` TINYINT(1) NOT NULL DEFAULT 0,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mcr_contract` (`contract_id`, `remind_on`),
  CONSTRAINT `fk_mcr_contract` FOREIGN KEY (`contract_id`) REFERENCES `marina_contracts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_berth_absences` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `slip_id` INT UNSIGNED NOT NULL,
  `contract_id` INT UNSIGNED DEFAULT NULL,
  `booking_id` INT UNSIGNED DEFAULT NULL COMMENT 'Holder booking that is away',
  `from_date` DATE NOT NULL COMMENT 'First night away',
  `to_date` DATE NOT NULL COMMENT 'Return day (exclusive)',
  `reason` VARCHAR(255) DEFAULT NULL,
  `allow_sublet` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mba_slip_dates` (`slip_id`, `from_date`, `to_date`),
  KEY `idx_mba_marina` (`marina_id`, `from_date`),
  CONSTRAINT `fk_mba_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mba_slip` FOREIGN KEY (`slip_id`) REFERENCES `slips` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mba_contract` FOREIGN KEY (`contract_id`) REFERENCES `marina_contracts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mba_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Berth holder away (temporary exit); host may sub-let the gap via CRM bookings';

CREATE TABLE `marina_staff_absences` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `host_id` INT UNSIGNED NOT NULL,
  `absence_type` ENUM('vacation','sick_leave','training','personal','other') NOT NULL DEFAULT 'vacation',
  `from_date` DATE NOT NULL,
  `to_date` DATE NOT NULL COMMENT 'Inclusive last day',
  `reason` VARCHAR(500) DEFAULT NULL,
  `status` ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `reviewed_by_host_id` INT UNSIGNED DEFAULT NULL,
  `reviewed_at` DATETIME DEFAULT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_msa_marina_dates` (`marina_id`, `from_date`),
  KEY `idx_msa_host` (`host_id`, `from_date`),
  CONSTRAINT `fk_msa_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_msa_host` FOREIGN KEY (`host_id`) REFERENCES `hosts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Team absences (vacation, sick leave, training)';

CREATE TABLE `marina_task_recurrences` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `template_task_id` BIGINT UNSIGNED NOT NULL COMMENT 'Task copied for each occurrence',
  `frequency` ENUM('daily','weekly','monthly') NOT NULL DEFAULT 'weekly',
  `interval_count` SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  `next_run_on` DATE NOT NULL,
  `ends_on` DATE DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_generated_task_id` BIGINT UNSIGNED DEFAULT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mtr_template` (`template_task_id`),
  KEY `idx_mtr_due` (`is_active`, `next_run_on`),
  CONSTRAINT `fk_mtr_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mtr_template` FOREIGN KEY (`template_task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Recurring maintenance tasks; occurrences generated lazily when tasks load';

-- --------------------------------------------------------
-- Marina hospitality & retail (20261016_160000_marina_hospitality_retail.sql)
-- --------------------------------------------------------

CREATE TABLE `marina_outlets` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `kind` ENUM('restaurant','bar','cafe','shop','fuel','front_desk','other') NOT NULL DEFAULT 'restaurant',
  `description` TEXT DEFAULT NULL,
  `opening_hours` VARCHAR(255) DEFAULT NULL,
  `photo_url` VARCHAR(1024) DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mo_marina` (`marina_id`, `is_active`),
  CONSTRAINT `fk_mo_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Points of sale inside a marina: restaurant, bar, chandlery, fuel dock, hotel desk';

CREATE TABLE `marina_inventory_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `outlet_id` INT UNSIGNED DEFAULT NULL COMMENT 'Default outlet / storage location',
  `sku` VARCHAR(64) DEFAULT NULL,
  `barcode` VARCHAR(64) DEFAULT NULL,
  `name` VARCHAR(200) NOT NULL,
  `category` VARCHAR(80) DEFAULT NULL,
  `unit_label` VARCHAR(32) DEFAULT NULL COMMENT 'each, L, kg, bottle…',
  `sale_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `cost_price` DECIMAL(12,2) DEFAULT NULL,
  `tax_rate` DECIMAL(6,4) NOT NULL DEFAULT 0.0000,
  `track_stock` TINYINT(1) NOT NULL DEFAULT 1,
  `stock_qty` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `low_stock_threshold` DECIMAL(14,3) DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mii_sku` (`marina_id`, `sku`),
  KEY `idx_mii_marina` (`marina_id`, `is_active`, `category`),
  CONSTRAINT `fk_minv_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_minv_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `marina_outlets` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Products and stock (chandlery, bar, fuel, kitchen supplies)';

CREATE TABLE `marina_inventory_movements` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `item_id` INT UNSIGNED NOT NULL,
  `qty_delta` DECIMAL(14,3) NOT NULL,
  `reason` ENUM('purchase','sale','adjustment','waste','return','count') NOT NULL,
  `unit_cost` DECIMAL(12,2) DEFAULT NULL,
  `reference` VARCHAR(120) DEFAULT NULL,
  `pos_sale_id` INT UNSIGNED DEFAULT NULL,
  `stock_after` DECIMAL(14,3) NOT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mim_item` (`item_id`, `created_at`),
  CONSTRAINT `fk_mim_item` FOREIGN KEY (`item_id`) REFERENCES `marina_inventory_items` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Stock ledger; stock_qty on the item is the running balance';

CREATE TABLE `marina_menu_categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `outlet_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mmc_outlet` (`outlet_id`, `sort_order`),
  CONSTRAINT `fk_mmc_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `marina_outlets` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_menu_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `outlet_id` INT UNSIGNED NOT NULL,
  `category_id` INT UNSIGNED DEFAULT NULL,
  `name` VARCHAR(160) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `tax_rate` DECIMAL(6,4) NOT NULL DEFAULT 0.0000,
  `allergens_json` JSON DEFAULT NULL COMMENT '["gluten","dairy",...]',
  `tags_json` JSON DEFAULT NULL COMMENT '["vegan","spicy",...]',
  `photo_url` VARCHAR(1024) DEFAULT NULL,
  `inventory_item_id` INT UNSIGNED DEFAULT NULL COMMENT 'Deduct 1 unit per sale (e.g. bottled drinks)',
  `is_available` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mmi_outlet` (`outlet_id`, `category_id`, `sort_order`),
  CONSTRAINT `fk_mmi_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `marina_outlets` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mmi_category` FOREIGN KEY (`category_id`) REFERENCES `marina_menu_categories` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mmi_inventory` FOREIGN KEY (`inventory_item_id`) REFERENCES `marina_inventory_items` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_pos_sales` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `marina_id` INT UNSIGNED NOT NULL,
  `outlet_id` INT UNSIGNED DEFAULT NULL,
  `sale_number` VARCHAR(32) NOT NULL,
  `settlement` ENUM('paid','charged_to_stay','invoiced') NOT NULL DEFAULT 'paid',
  `status` ENUM('completed','void') NOT NULL DEFAULT 'completed',
  `payment_method` ENUM('cash','card','transfer','other') DEFAULT NULL,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `booking_id` INT UNSIGNED DEFAULT NULL,
  `invoice_id` INT UNSIGNED DEFAULT NULL,
  `post_stay_charge_id` INT UNSIGNED DEFAULT NULL,
  `subtotal` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `tax_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `note` VARCHAR(500) DEFAULT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `voided_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mps_public` (`public_id`),
  UNIQUE KEY `uq_mps_number` (`marina_id`, `sale_number`),
  KEY `idx_mps_marina_date` (`marina_id`, `created_at`),
  CONSTRAINT `fk_mps_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mps_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `marina_outlets` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mps_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mps_invoice` FOREIGN KEY (`invoice_id`) REFERENCES `marina_invoices` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Point-of-sale tickets: paid now, charged to a berth stay, or invoiced';

CREATE TABLE `marina_pos_sale_lines` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sale_id` INT UNSIGNED NOT NULL,
  `source` ENUM('inventory','menu','custom') NOT NULL DEFAULT 'custom',
  `inventory_item_id` INT UNSIGNED DEFAULT NULL,
  `menu_item_id` INT UNSIGNED DEFAULT NULL,
  `description` VARCHAR(255) NOT NULL,
  `quantity` DECIMAL(12,3) NOT NULL DEFAULT 1.000,
  `unit_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `tax_rate` DECIMAL(6,4) NOT NULL DEFAULT 0.0000,
  `line_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  KEY `idx_mpsl_sale` (`sale_id`),
  CONSTRAINT `fk_mpsl_sale` FOREIGN KEY (`sale_id`) REFERENCES `marina_pos_sales` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_room_types` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `capacity` SMALLINT UNSIGNED NOT NULL DEFAULT 2,
  `base_rate` DECIMAL(12,2) NOT NULL DEFAULT 0.00 COMMENT 'Per night',
  `tax_rate` DECIMAL(6,4) NOT NULL DEFAULT 0.0000,
  `amenities_json` JSON DEFAULT NULL,
  `photo_url` VARCHAR(1024) DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mrt_marina` (`marina_id`, `is_active`),
  CONSTRAINT `fk_mrt_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_rooms` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `room_type_id` INT UNSIGNED NOT NULL,
  `room_number` VARCHAR(32) NOT NULL,
  `floor` VARCHAR(16) DEFAULT NULL,
  `status` ENUM('available','out_of_service') NOT NULL DEFAULT 'available',
  `housekeeping` ENUM('clean','dirty','inspected') NOT NULL DEFAULT 'clean',
  `notes` VARCHAR(500) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mr_number` (`marina_id`, `room_number`),
  CONSTRAINT `fk_mr_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mr_type` FOREIGN KEY (`room_type_id`) REFERENCES `marina_room_types` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_room_bookings` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `marina_id` INT UNSIGNED NOT NULL,
  `room_id` INT UNSIGNED NOT NULL,
  `booking_number` VARCHAR(32) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `berth_booking_id` INT UNSIGNED DEFAULT NULL COMMENT 'Optional link to the guest''s berth stay',
  `check_in` DATE NOT NULL,
  `check_out` DATE NOT NULL,
  `guests` SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  `nightly_rate` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `status` ENUM('reserved','checked_in','checked_out','cancelled','no_show') NOT NULL DEFAULT 'reserved',
  `notes` VARCHAR(1000) DEFAULT NULL,
  `invoice_id` INT UNSIGNED DEFAULT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mrb_public` (`public_id`),
  UNIQUE KEY `uq_mrb_number` (`marina_id`, `booking_number`),
  KEY `idx_mrb_room_dates` (`room_id`, `check_in`, `check_out`),
  CONSTRAINT `fk_mrb_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mrb_room` FOREIGN KEY (`room_id`) REFERENCES `marina_rooms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mrb_berth_booking` FOREIGN KEY (`berth_booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mrb_invoice` FOREIGN KEY (`invoice_id`) REFERENCES `marina_invoices` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Marina-hotel room reservations (host-created)';


-- --------------------------------------------------------
-- Marina conversations (20261107_120000_marina_conversations.sql)
-- --------------------------------------------------------


CREATE TABLE `marina_conversations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL COMMENT 'Guest (users.id)',
  `booking_id` INT UNSIGNED DEFAULT NULL COMMENT 'NULL = pre-booking inquiry',
  `subject` VARCHAR(200) DEFAULT NULL,
  `status` ENUM('open','snoozed','closed') NOT NULL DEFAULT 'open',
  `snoozed_until` DATETIME DEFAULT NULL,
  `assigned_host_id` INT UNSIGNED DEFAULT NULL,
  `inquiry_check_in` DATE DEFAULT NULL,
  `inquiry_check_out` DATE DEFAULT NULL,
  `last_message_at` DATETIME DEFAULT NULL,
  `last_message_preview` VARCHAR(255) DEFAULT NULL,
  `last_sender_type` ENUM('guest','host','system','automation','admin') DEFAULT NULL,
  `guest_locale` VARCHAR(5) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mc_booking` (`booking_id`),
  KEY `idx_mc_marina_last` (`marina_id`, `last_message_at`),
  KEY `idx_mc_user` (`user_id`, `last_message_at`),
  KEY `idx_mc_assignee` (`assigned_host_id`),
  KEY `idx_mc_status_last` (`status`, `last_message_at`),
  CONSTRAINT `fk_mc_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mc_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mc_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mc_assignee` FOREIGN KEY (`assigned_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Marina ⇄ guest threads (per booking, or pre-booking inquiry)';

CREATE TABLE `marina_conversation_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `conversation_id` INT UNSIGNED NOT NULL,
  `sender_type` ENUM('guest','host','system','automation','admin') NOT NULL COMMENT 'admin = DockNow platform staff (shown as DockNow Chat)',
  `sender_user_id` INT UNSIGNED DEFAULT NULL,
  `sender_host_id` INT UNSIGNED DEFAULT NULL,
  `kind` ENUM('text','note','card','system') NOT NULL DEFAULT 'text' COMMENT 'note = internal, never shown to guest',
  `body` TEXT DEFAULT NULL,
  `card_json` JSON DEFAULT NULL,
  `template_id` INT UNSIGNED DEFAULT NULL,
  `automation_id` INT UNSIGNED DEFAULT NULL,
  `client_nonce` VARCHAR(64) DEFAULT NULL COMMENT 'Idempotency key from the sender',
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mcm_nonce` (`conversation_id`, `client_nonce`),
  KEY `idx_mcm_conv` (`conversation_id`, `id`),
  KEY `idx_mcm_sender_user` (`sender_user_id`, `created_at`),
  CONSTRAINT `fk_mcm_conv` FOREIGN KEY (`conversation_id`) REFERENCES `marina_conversations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_conversation_attachments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `message_id` INT UNSIGNED NOT NULL,
  `url` VARCHAR(1024) NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `mime_type` VARCHAR(120) DEFAULT NULL,
  `size_bytes` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mca_msg` (`message_id`),
  CONSTRAINT `fk_mca_msg` FOREIGN KEY (`message_id`) REFERENCES `marina_conversation_messages` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_conversation_reads` (
  `conversation_id` INT UNSIGNED NOT NULL,
  `participant_type` ENUM('guest','host') NOT NULL,
  `participant_id` INT UNSIGNED NOT NULL,
  `last_read_message_id` INT UNSIGNED NOT NULL DEFAULT 0,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`conversation_id`, `participant_type`, `participant_id`),
  CONSTRAINT `fk_mcr_conv` FOREIGN KEY (`conversation_id`) REFERENCES `marina_conversations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Per-person read cursor (shared inbox, individual unread)';

CREATE TABLE `marina_message_templates` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `category` VARCHAR(40) NOT NULL DEFAULT 'general',
  `body_en` TEXT NOT NULL,
  `body_es` TEXT DEFAULT NULL,
  `usage_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mmt_marina` (`marina_id`, `is_active`),
  CONSTRAINT `fk_mmt_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_message_automations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `template_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `trigger_type` ENUM('booking_confirmed','before_check_in','check_in_day','before_check_out','after_check_out') NOT NULL,
  `offset_days` INT NOT NULL DEFAULT 0,
  `send_hour` TINYINT UNSIGNED NOT NULL DEFAULT 9 COMMENT 'Marina-local hour (0-23)',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mma_marina` (`marina_id`, `is_active`),
  CONSTRAINT `fk_mma_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mma_template` FOREIGN KEY (`template_id`) REFERENCES `marina_message_templates` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_message_automation_runs` (
  `automation_id` INT UNSIGNED NOT NULL,
  `booking_id` INT UNSIGNED NOT NULL,
  `message_id` INT UNSIGNED DEFAULT NULL,
  `sent_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`automation_id`, `booking_id`),
  CONSTRAINT `fk_mmar_auto` FOREIGN KEY (`automation_id`) REFERENCES `marina_message_automations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Dedup: an automation fires once per booking';

CREATE TABLE `marina_scheduled_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `conversation_id` INT UNSIGNED NOT NULL,
  `host_id` INT UNSIGNED NOT NULL,
  `body` TEXT NOT NULL,
  `send_at` DATETIME NOT NULL COMMENT 'UTC',
  `status` ENUM('pending','sent','cancelled') NOT NULL DEFAULT 'pending',
  `message_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_msm_due` (`status`, `send_at`),
  KEY `idx_msm_conv` (`conversation_id`),
  CONSTRAINT `fk_msm_conv` FOREIGN KEY (`conversation_id`) REFERENCES `marina_conversations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `marina_conversation_settings` (
  `marina_id` INT UNSIGNED NOT NULL,
  `arrival_instructions_en` TEXT DEFAULT NULL,
  `arrival_instructions_es` TEXT DEFAULT NULL,
  `away_message_en` TEXT DEFAULT NULL,
  `away_message_es` TEXT DEFAULT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`marina_id`),
  CONSTRAINT `fk_mcs_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Source of {{arrival_instructions}} and away auto-reply';

-- Conversations hardening (20261130_120000_conversations_hardening.sql)

CREATE TABLE `marina_conversation_notifications` (
  `conversation_id` INT UNSIGNED NOT NULL,
  `participant_type` ENUM('guest','host') NOT NULL,
  `participant_id` INT UNSIGNED NOT NULL,
  `last_notified_message_id` INT UNSIGNED NOT NULL DEFAULT 0,
  `notified_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`conversation_id`, `participant_type`, `participant_id`),
  CONSTRAINT `fk_mcn_conv` FOREIGN KEY (`conversation_id`) REFERENCES `marina_conversations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Unread-message email cursor (one email per thread per batch)';

CREATE TABLE `marina_conversation_blocks` (
  `marina_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `blocked_by_host_id` INT UNSIGNED DEFAULT NULL,
  `reason` VARCHAR(500) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`marina_id`, `user_id`),
  KEY `idx_mcb_user` (`user_id`),
  CONSTRAINT `fk_mcb_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mcb_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Guest blocked from messaging a marina';

CREATE TABLE `marina_conversation_reports` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `conversation_id` INT UNSIGNED NOT NULL,
  `message_id` INT UNSIGNED DEFAULT NULL,
  `reporter_user_id` INT UNSIGNED NOT NULL,
  `reason` ENUM('spam','harassment','scam','inappropriate','other') NOT NULL,
  `details` VARCHAR(1000) DEFAULT NULL,
  `status` ENUM('open','reviewed','dismissed') NOT NULL DEFAULT 'open',
  `reviewed_by_host_id` INT UNSIGNED DEFAULT NULL,
  `reviewed_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mcrp_status` (`status`, `created_at`),
  KEY `idx_mcrp_conv` (`conversation_id`),
  CONSTRAINT `fk_mcrp_conv` FOREIGN KEY (`conversation_id`) REFERENCES `marina_conversations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Guest reports, reviewed by platform admins';

CREATE TABLE `marina_conversation_booking_state` (
  `booking_id` INT UNSIGNED NOT NULL,
  `status` VARCHAR(32) NOT NULL,
  `check_in_date` DATE NOT NULL,
  `check_out_date` DATE NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`booking_id`),
  CONSTRAINT `fk_mcbs_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Last booking state seen by the conversations cron (event diffing)';

-- Platform admin access log (20261130_130000_platform_conversation_audit.sql)

CREATE TABLE `platform_conversation_audit` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `host_id` INT UNSIGNED NOT NULL COMMENT 'Platform admin (hosts.id)',
  `conversation_id` INT UNSIGNED NOT NULL,
  `action` ENUM('view','message','note','report_update') NOT NULL,
  `detail` VARCHAR(255) DEFAULT NULL COMMENT 'message id, or report id + new status',
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pca_conv` (`conversation_id`, `created_at`),
  KEY `idx_pca_host` (`host_id`, `created_at`),
  CONSTRAINT `fk_pca_conv` FOREIGN KEY (`conversation_id`) REFERENCES `marina_conversations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Who on the DockNow team viewed or posted in which conversation';


-- --------------------------------------------------------
-- Migration ledger (scripts/apply-migrations.sh · npm run db:migrate). Baseline 2026-11-30: all
-- 76 files up to 20261130_130000 recorded as applied (they had been applied by hand).

CREATE TABLE `schema_migrations` (
  `filename` VARCHAR(255) NOT NULL,
  `applied_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`filename`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Marina directory claims (20261130_150000_marina_directory_claims.sql)

CREATE TABLE `marina_claims` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `marina_id` INT UNSIGNED NOT NULL,
  `kind` ENUM('claim','ownership_dispute') NOT NULL DEFAULT 'claim'
    COMMENT 'ownership_dispute = "report incorrect owner" on an already claimed marina',
  `status` ENUM('email_pending','pending_review','approved','rejected','cancelled') NOT NULL DEFAULT 'email_pending',
  `full_name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(40) DEFAULT NULL,
  `job_title` VARCHAR(120) DEFAULT NULL,
  `message` VARCHAR(2000) DEFAULT NULL,
  `email_code_hash` CHAR(64) DEFAULT NULL COMMENT 'sha256 of the 6-digit email code',
  `email_code_expires_at` DATETIME DEFAULT NULL,
  `email_code_attempts` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `email_verified_at` DATETIME DEFAULT NULL,
  `email_domain_match` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Email domain equals the marina website domain',
  `phone_verified_at` DATETIME DEFAULT NULL COMMENT 'DockNow called the listed marina phone and confirmed',
  `phone_verified_by_host_id` INT UNSIGNED DEFAULT NULL,
  `phone_check_note` VARCHAR(500) DEFAULT NULL,
  `reviewed_by_host_id` INT UNSIGNED DEFAULT NULL,
  `reviewed_at` DATETIME DEFAULT NULL,
  `review_note` VARCHAR(1000) DEFAULT NULL,
  `host_id` INT UNSIGNED DEFAULT NULL COMMENT 'Host account linked on approval',
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mcl_public` (`public_id`),
  KEY `idx_mcl_marina_status` (`marina_id`, `status`),
  KEY `idx_mcl_status_created` (`status`, `created_at`),
  KEY `idx_mcl_email` (`email`),
  CONSTRAINT `fk_mcl_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Ownership claims for directory marinas (and disputes on claimed ones)';

CREATE TABLE `marina_listing_watchers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `locale` VARCHAR(5) DEFAULT NULL,
  `notified_at` DATETIME DEFAULT NULL COMMENT 'Emailed when the marina became bookable',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mlw_marina_email` (`marina_id`, `email`),
  KEY `idx_mlw_pending` (`marina_id`, `notified_at`),
  CONSTRAINT `fk_mlw_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='"Notify me when bookable" sign-ups on directory listings';
