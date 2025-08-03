const catchAsync = require('../../utils/catchAsync');
const {topicService, categoryService, blogService, favoriteService} = require('../../services');
const {Favorite} = require('../../models');
const mongoose = require('mongoose');

const getWorkoutPageData = catchAsync(async (req, res) => {
    const {category} = req.query;
    let topics;
    let blogs;
    let featuredBlog;
    const categoryQuery = {
        sort: '-order',
        module: "blog",
        isActive: 'true',
        isFeatured: 'true',
        fields: "name,_id,hasNew,image,isFeatured,isPopular,isActive,module"
    };

    let blogsQuery = {
        sort: '-order',
        isPublished: 'true',
        fields: "title,_id,description,image,video,category,topics,author,isPublished,isPopular,isFeatured,isDeleted"
    };

    let featuredBlogsQuery = {
        sort: '-order',
        isPublished: 'true',
        isDeleted: "false",
        isFeatured: "true",
        page: 1,
        limit: 50,
        fields: "title,_id,description,image,video,category,topics,author,isPublished,isPopular,isFeatured,isDeleted"
    }
    const categories = await categoryService.getAllCategories({query:categoryQuery});

    if(!category && categories && categories.data && categories.data.length>0){
        const catId = categories.data[0]._id;
        blogsQuery = {category: String(catId), ...blogsQuery};
        featuredBlogsQuery = {
            category: String(catId),
            ...featuredBlogsQuery
        };

        const topicsQuery = {
            sort: '-order',
            isActive: 'true',
            isFeatured: 'true',
            category: String(catId),
            fields: "name,_id,isFeatured,isPopular,isActive"
        };
        topics = await topicService.getAllTopics({query: topicsQuery});
        blogs = await blogService.fetchAllBlogs({query: blogsQuery});
        featuredBlog = await blogService.fetchAllBlogs({query: featuredBlogsQuery});
    }
    else{
        const catId = category;
        blogsQuery = {category: String(catId), ...blogsQuery};
        featuredBlogsQuery = {category: String(catId),isFeatured: "true", ...featuredBlogsQuery};

        const topicsQuery = {
            sort: '-order',
            isActive: 'true',
            isFeatured: 'true',
            category: String(catId), 
            fields: "name,_id,isFeatured,isPopular,isActive"
        };
        topics = await topicService.getAllTopics({query: topicsQuery});
        blogs = await blogService.fetchAllBlogs({query: blogsQuery});
        featuredBlog = await blogService.fetchAllBlogs({query: featuredBlogsQuery});
    }

    // const featuredWorkout = await userWorkoutService.fetchAllWorkoutsWithoutPagination({query: featuredWorkoutQuery});
    // const workouts = await userWorkoutService.fetchAllWorkoutsForPopularCategories(popularCategories, {query:workoutQuery})
    // const trainers = await trainerService.getAllTrainers({query:trainerQuery})
    // const bodyParts = await targetService.getAllTargets({query:bodyPartsQuery})

    const results = {
        featuredBlog: featuredBlog.data,
        categories: categories.data,
        topics: topics?topics.data: topics,
        blogs: blogs.data,
        pagination: blogs.pagination
    }
    res.status(200).json({
        status: true,
        data: results,
        message: "Workouts page data fetched successfully."
    });
});

const getOneBlog = catchAsync(async (req, res) => {
    try{
        const workoutId = req.params.blogId;

        if (!mongoose.Types.ObjectId.isValid(workoutId)) {
            return res.status(400).send({
                status: false,
                message: "Invalid blog ID format"
            });
        }
        const workouts =  await blogService.fetchSingleBlog(workoutId);
        if(workouts){
            res.status(200).send({
                status: true,
                data: workouts
            });
        }
        else{
            res.status(404).send({
                status: false,
                message: "Blog Not found"
            });
        }
    }
    catch(e){
        console.log(e);
        res.status(500).send({
            status: false,
            message: "Error while fetching the workouts."
        });
    }
});

const getAllBlogs = catchAsync(async (req, res) => {
    try{
        const workoutQuery = {
            sort: '-order',
            fields: "title,_id,description,image,video,category,topics,author,isPublished,isPopular,isFeatured,isDeleted"
        };
        const {data, pagination} = await blogService.fetchAllBlogs({query: {...req.query, ...workoutQuery}});
        res.status(200).send({
            status: true,
            data,
            pagination
        });
    }
    catch(e){
        console.log(e);
        res.status(500).send({
            status: false,
            message: "Error while fetching the workouts."
        }); 
    }
});

const toggleFavoriteBlog = catchAsync(async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try{
        const userId = req.user.id;
        const blogId = req.params.blogId;
        // Check if the workout exists
        const blog = await blogService.fetchSingleBlog(blogId);
        if (!blog) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ status: false, message: "Blog not found." });
        }
    
        // Check if the favorite already exists
        const existingFavorite = await favoriteService.getOneFavoriteRecord({
            user: userId,
            item: blogId,
            itemType: 'Blogs'
        });

        if (existingFavorite) {
            // Remove favorite
            await favoriteService.deleteOneFavoriteRecord(existingFavorite._id, session);
        
            // Decrement countFavorite in the workout
            await favoriteService.updateBlogFavoriteCount(blogId, "DEC", session);
            await session.commitTransaction();
            session.endSession();
            return res.status(200).json({ 
                status: true, 
                data:{
                    isFavorite: false
                }, 
                message: "Blog removed from favorites" });
          } 
          else {
            await Favorite.create([{
              user: userId,
              item: blogId,
              itemType: 'Blogs'
            }], {session});
        
            // Increment countFavorite in the workout
            await favoriteService.updateBlogFavoriteCount(blogId, "INC", session);
            await session.commitTransaction();
            session.endSession();
            return res.status(200).json({ 
                status: true, 
                data:{
                    isFavorite: true
                },
                message: "Blog added to favorites" 
            });
          }
    }
    catch(e){
        await session.abortTransaction();
        session.endSession();
        console.log(e);
        return res.status(500).json({ status: false, message: "Something went wrong while toggling favorite blog" });
    }
});

module.exports = {
    getWorkoutPageData,
    getOneBlog,
    getAllBlogs,
    toggleFavoriteBlog
}