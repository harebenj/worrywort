module Api
  module Admin
    class UsersController < ApplicationController
      before_action :require_admin!
      before_action :set_target_user, only: [ :destroy ]

      def index
        users = User.order(:created_at, :id)
        render json: { users: users.map { |u| serialize_admin_user(u) } }
      end

      def create
        user = User.new(user_params)
        if user.save
          user.settings_record
          render json: { user: serialize_admin_user(user) }, status: :created
        else
          render json: { errors: user.errors.full_messages }, status: :unprocessable_entity
        end
      end

      def destroy
        if @target_user.id == current_user.id
          render json: { errors: [ "You cannot delete your own account" ] }, status: :unprocessable_entity
          return
        end

        @target_user.destroy!
        head :no_content
      end

      private

      def require_admin!
        return if current_user.admin?

        render json: { errors: [ "Admin access required" ] }, status: :forbidden
      end

      def set_target_user
        @target_user = User.find(params[:id])
      rescue ActiveRecord::RecordNotFound
        render json: { errors: [ "User not found" ] }, status: :not_found
      end

      def user_params
        params.require(:user).permit(:name, :email, :password, :admin)
      end

      def serialize_admin_user(user)
        user.as_json(only: [ :id, :name, :email, :admin, :created_at ])
      end
    end
  end
end
