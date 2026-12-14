
import React from "react";
import { GoogleLogin } from "@react-oauth/google";

const GoogleLoginButton = ({ onSuccess, onError }) => {
  return (
    <div className="google-login-container">
      <GoogleLogin
        onSuccess={(response) => {
          if (response.credential) {
            onSuccess(response.credential);
          } else {
            onError?.();
          }
        }}
        onError={() => {
          onError?.();
        }}
        theme="outline"
        size="large"
        shape="rectangular"
        text="continue_with"
        width="320"
      />
    </div>
  );
};

export default GoogleLoginButton;
