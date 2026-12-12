module Api
  class SessionsController < ApplicationController
    skip_before_action :authenticate_user!, only: [ :create ]

    def show
      render json: { user: serialize_user(current_user) }
    end

    def create
      user = User.authenticate_by(
        email: session_params[:email],
        password: session_params[:password]
      )

      if user.nil?
        render json: { errors: [ "Invalid email or password" ] }, status: :unauthorized
        return
      end

      _, raw_token = Session.issue_for(user, user_agent: request.user_agent)
      render json: { token: raw_token, user: serialize_user(user) }, status: :created
    end

    def destroy
      current_session.destroy!
      head :no_content
    end

    private

    def session_params
      params.require(:session).permit(:email, :password)
    end
  end
end
