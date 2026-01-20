// Central export file for all models
// Import this file to ensure all associations are properly set up

import User from "./user.js";
import RefreshToken from "./refreshToken.js";
import ParentProfile from "./parentProfile.js";
import CaregiverProfile from "./caregiverProfile.js";
import Child from "./child.js";
import PickupAuthorization from "./pickupAuthorization.js";
import CaregiverProfessionalDetails from "./caregiverProfessionalDetails.js";
import CaregiverCertification from "./caregiverCertification.js";
import SecureFile from "./secureFile.js";

export {
    User,
    RefreshToken,
    ParentProfile,
    CaregiverProfile,
    Child,
    PickupAuthorization,
    CaregiverProfessionalDetails,
    CaregiverCertification,
    SecureFile
};

export default {
    User,
    RefreshToken,
    ParentProfile,
    CaregiverProfile,
    Child,
    PickupAuthorization,
    CaregiverProfessionalDetails,
    CaregiverCertification,
    SecureFile
};
